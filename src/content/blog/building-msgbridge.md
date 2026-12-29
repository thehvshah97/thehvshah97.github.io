---
title: "Why I Built msgbridge: Notes on Designing an Any-to-Any Message Bridge in Go"
description: "How a single canonical message envelope, late-bound JSON config, and shutdown-safe manual acks turn messy broker glue scripts into a small, testable Go pipeline—plus where you can actually use it."
pubDate: 2026-12-27
updatedDate: 2026-12-29
tags: ["go", "distributed-systems", "kafka", "aws-sqs", "architecture"]
draft: false
---

Almost every backend team eventually writes a glue script between two messaging systems. It starts innocently: a hundred lines of code pulling events off a Kafka topic and pushing them into an SQS queue. Six months later someone needs SQS back into Kafka for a replay, or wants to dump messages to a file to debug a flaky consumer, or needs a quick filter before forwarding.

Before long, you don't have a bridge — you have a small matrix of one-off programs, each with its own retry assumptions, shutdown bugs, and copy-pasted SDK boilerplate.

I built [**msgbridge**](https://github.com/thehvshah97/msgbridge) in Go to explore what happens when you step back and model that problem cleanly from day one: an extensible, any-to-any message bridge where adding a new broker doesn't force you to write `N` new integrations.

This post isn't a setup guide (the README handles that). It's about the design choices that made the architecture click, the subtle delivery-guarantee traps that showed up as soon as real brokers entered the picture, and the real-world situations where a tiny single-binary bridge is genuinely useful.

## Turning `N×M` Glue Code into `N+M`

The core idea is old and still hard to beat: pick one canonical internal envelope, and never let broker-specific SDK types leak past their own package.

In `msgbridge`, the entire `core/` package has **zero external dependencies**. It imports only the Go standard library and defines three tiny interfaces:

```go
type Source interface {
	Read(ctx context.Context) (Message, error)
	Close() error
}

type Sink interface {
	Write(ctx context.Context, msg Message) error
	Close() error
}

type Transform interface {
	Apply(ctx context.Context, msg Message) ([]Message, error)
}
```

Everything flows through one path:

```text
[Source] ──► core.Message ──► [Transform...] ──► core.Message ──► [Sink]
 (N inputs)                     (0 / 1 / N)                       (M outputs)
```

Notice what happens when you add a new system:

- Implementing `kafka` once immediately unlocks `kafka → sqs`, `kafka → file`, `kafka → stdout`, and `stdin → kafka`.
- Testing a new transform doesn't require Kafka or AWS at all — just pass a `core.Message` in memory.

### Keeping Config Decoupled with `json.RawMessage`

A common mistake in plugin architectures is letting a giant central config struct accumulate fields for every integration (`KafkaBrokers`, `SQSQueueURL`, `FilePath`, `ContainsSubstring`, …). At that point, "extensible" is mostly wishful thinking.

Instead, the registry maps string names to factories that accept `json.RawMessage`:

```go
type (
	SourceFactory    func(raw json.RawMessage) (Source, error)
	SinkFactory      func(raw json.RawMessage) (Sink, error)
	TransformFactory func(raw json.RawMessage) (Transform, error)
)
```

Each connector parses and validates its own JSON config struct. `core` only knows that a pipeline has a `source`, zero or more `transforms`, and a `sink`. That boundary also pays off if you embed `msgbridge` as a Go library: you can register your own custom connector in `main.go` (or your own binary) without modifying a single line inside `core/`.

## One `Transform` Interface for Filtering, Mutating, and Fan-Out

Returning `[]Message` instead of `(Message, bool, error)` from `Transform.Apply` felt slightly odd at first, because the simplest starter transform (`contains`) only filters. But it collapses three separate concepts into one contract:

- **0 messages:** drop / filter the message
- **1 message:** pass through or transform in place
- **N messages:** split or fan out one input into multiple downstream records

There is a catch that trips people up almost immediately when they combine filtering with durable brokers: **dropping a message is still successful processing**.

In `core/pipeline.go`, when a transform chain filters a message down to zero items, `handleMessage` returns `nil` early:

```go
// Early exit when all messages were filtered out; caller still acks nil.
if len(current) == 0 {
	return nil
}
```

If you forgot that and skipped the ack when a message was filtered out, a Kafka consumer group would never advance past the dropped record, and SQS would redeliver the ignored message after every visibility timeout forever.

## The Hard Part: Delivery Guarantees Across Very Different Brokers

On `stdin → stdout`, every message is fire-and-forget. The moment you wire up **Kafka** (`franz-go`) and **AWS SQS** (AWS SDK v2), the abstraction meets reality.

Kafka is a partitioned commit log where progress is tracked by committing offsets per consumer group. SQS is a queue where messages are hidden during a visibility timeout and only vanish when you explicitly call `DeleteMessage` with a receipt handle.

`msgbridge` bridges that gap without making `core` aware of offsets or receipt handles by attaching an unexported callback directly to `core.Message`:

```go
type AckFunc func(err error)

type Message struct {
	ID        string            `json:"id"`
	Key       string            `json:"key,omitempty"`
	Source    string            `json:"source,omitempty"`
	Timestamp time.Time         `json:"timestamp"`
	Headers   map[string]string `json:"headers,omitempty"`
	Payload   []byte            `json:"payload"`

	// Unexported from JSON; used strictly in-memory for delivery guarantees.
	Ack AckFunc `json:"-"`
}
```

Because `Ack` lives on the message and is driven by `Pipeline.Run`, connectors stay dumb and honest:

- **Kafka source:** Auto-commit is explicitly disabled (`kgo.DisableAutoCommit()`). The callback only calls `CommitRecords` when `err == nil` and a consumer group is configured.
- **SQS source:** The callback only calls `DeleteMessage` when `err == nil`. On sink failure, it does nothing — letting SQS automatically make the message visible again once `visibility_timeout` expires.

### The Graceful Shutdown Trap

Here's a subtle bug that shows up right when you hit `Ctrl+C` or send `SIGTERM`:

Suppose the pipeline reads a message, successfully writes it to the sink, and *right then* the parent context gets canceled because a container is rolling over. If the `Ack` callback reused that canceled `ctx`, `CommitRecords` or `DeleteMessage` would immediately fail — guaranteeing a duplicate delivery on restart even though the write already succeeded.

Both connectors avoid this by creating a fresh, short-lived timeout context inside `Ack`:

```go
// Use a fresh short-lived context so a message already written to the
// Sink still commits its offset even if the pipeline is shutting down.
commitCtx, cancel := context.WithTimeout(context.Background(), commitTimeout)
defer cancel()
```

It's a small detail (5 seconds for both Kafka commits and SQS deletes), and it makes a real difference when running bridges in containers that redeploy regularly.

### Broker Translation Quirks Worth Knowing

"Any-to-any" doesn't mean the underlying semantics magically become identical. A few translation rules live right inside the connectors:

- **Deterministic Kafka IDs:** Kafka records don't have a built-in UUID, so the source synthesizes `msg.ID` as `<topic>-<partition>-<offset>`.
- **SQS FIFO queues:** When a queue URL ends in `.fifo`, the SQS sink maps `msg.Key` (or a configured fallback `message_group_id`) to `MessageGroupId`, and `msg.ID` to `MessageDeduplicationId`. That turns Kafka's partition key and deterministic offset ID into something meaningful on the SQS side.
- **SQS attribute limits:** SQS rejects empty string attribute values and caps `MessageAttributes` at 10 per message, so the sink silently skips empty values and stops at 10.
- **Lossless JSONL payloads:** Because `Payload` is `[]byte`, encoding `core.Message` as JSON automatically base64-encodes the payload. That looks slightly surprising when you inspect `output/errors.jsonl` by eye, but it means binary payloads (like Avro or Protobuf) survive round-trips to disk without corruption.

## Testing Without Spinning Up a Cluster

Local end-to-end testing uses Docker Compose with Kafka in KRaft mode (`apache/kafka:3.9.0`) and LocalStack for SQS — super helpful for actually watching messages cross brokers.

But unit tests shouldn't require Docker. Both broker connectors define tiny unexported interfaces covering only the SDK calls they actually use (`consumerClient` / `producerClient` in Kafka, `clientAPI` in SQS). All 20 unit tests across `core`, `kafka`, and `sqs` verify the contracts that actually matter — *don't commit or delete when the sink fails, do commit when a filter drops a message, retry with jitter without mutating originals, route poison pills to the DLQ, drain in-flight workers on shutdown, preserve keys and headers, handle standard and FIFO SQS queues* — in milliseconds with `go test -race ./...`.

## Phase 3: Retries, DLQs, Concurrency, and Graceful Drain

With the core loop and real broker acks in place, Phase 3 landed the reliability layer right where `handleMessage` used to fail fast. Every field is optional on `PipelineConfig` (omitting them preserves the sequential Phase 1/2 defaults: 1 attempt, no DLQ, concurrency 1, and a `30s` shutdown timeout), with a small `Duration` wrapper so configs accept readable strings like `"200ms"` or `"30s"` and fail fast via `cfg.Validate()`:

```json
{
  "dlq": {
    "type": "file",
    "config": { "path": "output/orders-dlq.jsonl", "format": "json" }
  },
  "retry": {
    "max_attempts": 3,
    "initial_delay": "200ms",
    "max_delay": "5s"
  },
  "concurrency": 4,
  "buffer_size": 16,
  "shutdown_timeout": "30s"
}
```

Four small details kept the behavior predictable under failure:

- **Exponential backoff with equal jitter + cloning:** Transform and sink errors retry with jittered backoff in `[delay/2, delay)`. Each attempt runs on `msg.Clone()` (copying headers and payload slices via `maps.Clone` and slice copy) so a mutating transform never corrupts a subsequent retry or the message sent to the DLQ.
- **Poison-pill isolation via DLQ:** When retries are exhausted and a `dlq` sink is configured, the original unmutated message is written to the DLQ with `dlq.error`, `dlq.attempts`, `dlq.pipeline`, and `dlq.timestamp` headers — and the source receives `Ack(nil)` so one bad message doesn't stall the rest of the stream. If the DLQ write itself fails (or no DLQ is configured), the source receives `Ack(err)` and the pipeline aborts.
- **Bounded concurrency with thread-safe sinks:** A shared worker pool processes up to `concurrency` messages through a bounded `buffer_size` channel. Because multiple workers can write at once, the `file` and `stdout` sinks synchronize `Write` (and `file.Close`) with a `sync.Mutex`.
- **Two-context graceful drain:** `Pipeline.Run` splits the lifecycle into `readCtx` and `workCtx` (`context.WithoutCancel(ctx)`). On `SIGINT`/`SIGTERM`, reading stops immediately — and any message that wasn't handed to a worker yet gets nacked for redelivery — while in-flight workers keep finishing transforms, retries, sink/DLQ writes, and acks up to `shutdown_timeout`. If the drain window expires, `workCtx` cancels and unfinished messages are nacked so the broker redelivers them.

## Real-World Examples Where You Can Use This

You don't need a sprawling platform team to hit a problem where a small, config-driven bridge pays for itself. Here are the scenarios where `msgbridge` fits naturally:

### 1. Decoupling a Kafka Core from Serverless AWS Workers (`kafka → sqs`)
Suppose your core backend publishes `orders` events to Kafka, and a separate team wants to run a lightweight AWS Lambda or ECS worker to send invoices or trigger webhooks. Giving that consumer VPC peering, Kafka SASL credentials, consumer-group tuning, and client upgrades just to read one topic is often overkill.

Point `msgbridge` at the `orders` topic and forward into an SQS queue. The downstream team gets native IAM permissions, built-in Lambda triggers, and simple scaling — while your Kafka cluster stays isolated behind a single, readable container.

### 2. Replaying or Backfilling SQS Events into Kafka (`sqs → kafka`)
Sometimes an SQS queue (or a dead-letter queue drained during an incident) holds messages you now need to inspect, fan out to multiple analytics consumers, or reprocess through a Kafka pipeline. Running `sqs-to-kafka` drains the queue into a dedicated topic like `orders-replayed`, preserving `MessageGroupId` as the Kafka key, message attributes as headers, and `SentTimestamp` as the timestamp.

### 3. Gradual Broker Migrations Across Teams
When migrating an organization from an AWS-native SQS setup to a shared Kafka backbone (or vice versa), big-bang cutovers are painful because producers and consumers rarely deploy in lockstep. Dropping a bridge between the old and new transports lets producers move at their own pace while legacy consumers keep reading from the system they already expect.

### 4. Local Debugging, Fixture Capture, and Synthetic Injection
This one is easy to underestimate. When an integration is misbehaving, juggling `kcat`, `kafka-console-consumer`, and `aws sqs receive-message` gets tedious fast. Because `stdin`, `stdout`, and `file` are first-class connectors, you can:

- Tap an SQS queue or Kafka topic straight into `stdout` or a JSONL file to capture real payloads, keys, and headers as regression fixtures.
- Replay saved lines from `stdin` or a file into a local Kafka topic or LocalStack queue during development.
- Stick a quick `contains` filter in front of a sink so you only capture or forward events matching a specific order ID, tenant, or `"error"` marker.

### 5. Lightweight Sidecar or Edge Forwarding
Because `msgbridge` compiles to a static, `CGO_ENABLED=0` binary inside a distroless nonroot image, it's tiny to ship as a container alongside an existing service — useful in environments where standing up a full JVM-based Kafka Connect cluster (with connectors, schema registries, and worker configs) would be far heavier than the problem deserves.

## Honest Tradeoffs (and What's Still Unfinished)

Phase 3 closed the biggest gap from `v0.1.0`, and there are still clear tradeoffs worth naming directly:

- **Ordering vs. concurrency:** Setting `concurrency > 1` boosts throughput across a bounded worker pool, but removes strict per-message ordering guarantees. When a fatal error triggers (for example, a failed DLQ write), already-queued messages are nacked immediately instead of hammering a failing sink or DLQ.
- **DLQ headers meet broker limits:** Routing failed messages to an SQS DLQ adds 4 `dlq.*` headers, which count toward SQS's 10-attribute cap per message — so a JSONL `file` DLQ is often safer when upstream messages carry lots of headers.
- **At-least-once duplicates on partial fan-out:** If a transform splits 1 message into 3 and writing message #2 fails after retries, message #1 has already landed downstream while the original source message gets DLQ'd or redelivered. Downstream consumers still need to be idempotent.
- **Simplicity over peak throughput:** The Kafka source commits offsets *per message* rather than in batches, and flattens duplicate Kafka header keys into a `map[string]string` (last key wins).
- **When *not* to use it:** If you need schema-aware CDC from Postgres, massive horizontally scaled throughput today, or managed connectors with zero ops, reach for Kafka Connect, Debezium, Vector, or AWS EventBridge Pipes. `msgbridge` shines in the smaller, sharper gap where you want a transparent Go binary you can read end-to-end in ten minutes.

## What's Next

Phases 1–3 are shipped (core contracts, Kafka/SQS connectors, and retries/DLQ/concurrency/graceful drain). Next up:

- **Phase 4 (Transforms & throughput):** JSON remap/routing, multi-sink fan-out, and batched writes (`SendMessageBatch`).
- **Phase 5 (Ecosystem):** RabbitMQ, Redis Streams, NATS, YAML configs, Prometheus/OpenTelemetry metrics, and a replay UI.

If you're learning distributed messaging patterns or just want a minimal reference for how Go connectors handle manual acks across Kafka and SQS, the code is on GitHub at [github.com/thehvshah97/msgbridge](https://github.com/thehvshah97/msgbridge).
