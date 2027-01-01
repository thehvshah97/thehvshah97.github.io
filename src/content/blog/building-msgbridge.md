---
title: "Why I Built msgbridge: Notes on Designing an Any-to-Any Message Bridge in Go"
description: "How a single canonical message envelope, late-bound config, shutdown-safe manual acks, and zero-dependency core turn messy broker glue scripts into a reliable, testable Go pipeline."
pubDate: 2026-12-27
updatedDate: 2027-01-02
tags: ["go", "distributed-systems", "kafka", "aws-sqs", "architecture"]
draft: false
---

Almost every backend team eventually writes a glue script between two messaging systems. It starts innocently: a hundred lines of code pulling events off a Kafka topic and pushing them into an SQS queue. Someone names it `temp-bridge` — which, by the laws of software engineering, guarantees it will still be running in production three years from now.

Six months later, another team needs SQS back into Kafka for a replay. Someone else wants to dump messages to a file to debug a flaky consumer, or add a quick filter, or forward a copy to RabbitMQ. Before long, you don't have a bridge — you have a small ecosystem of one-off programs, each with its own retry superstition, creative shutdown bug, and copy-pasted SDK boilerplate.

I built [**msgbridge**](https://github.com/thehvshah97/msgbridge) in Go to replace that sprawl with one clean, extensible, any-to-any message bridge — where adding a new broker doesn't force you to write `N` new integrations, and reading the engine doesn't require a pot of coffee and a flowchart.

This post isn't a setup guide (the README handles that). It's about the design choices that made the architecture hold up as real brokers, retries, batching, metrics, and replay tooling piled on — plus the subtle distributed-systems traps waiting to ambush anyone who bridges queues for a living.

## Turning `N×M` Glue Code into `N+M`

The core idea is old and still hard to beat: pick one canonical internal envelope, and never let broker-specific SDK types escape their own package.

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

Everything flows down one path:

```text
[Source] ──► core.Message ──► [Transform...] ──► core.Message ──► [Sink(s)]
 (N inputs)                     (0 / 1 / N)                       (M outputs)
```

Notice what happens when you add a new system:

- Implementing `kafka` once immediately unlocks `kafka → sqs`, `kafka → rabbitmq`, `kafka → redis`, `kafka → nats`, `kafka → file`, `kafka → stdout`, and `stdin → kafka`.
- Testing a new transform doesn't require Docker, AWS credentials, or a sacrificial dev cluster — just pass a `core.Message` in memory.

### Keeping Config Decoupled with `json.RawMessage`

A classic plugin-architecture trap is the giant central config struct that slowly turns into a junk drawer (`KafkaBrokers`, `SQSQueueURL`, `RedisMaxLen`, `RabbitRoutingKey`, `ContainsSubstring`, …). At that point, "extensible" is mostly a word you say during design reviews.

Instead, the registry maps string names to factories that accept `json.RawMessage`:

```go
type (
	SourceFactory    func(raw json.RawMessage) (Source, error)
	SinkFactory      func(raw json.RawMessage) (Sink, error)
	TransformFactory func(raw json.RawMessage) (Transform, error)
)
```

Each connector parses and validates its own config struct. `core` only knows that a pipeline has a `source`, zero or more `transforms`, and one or more `sinks`. If you embed `msgbridge` as a Go library, you can register a custom connector in your own binary without editing a single line inside `core/`.

## One `Transform` Interface for Filtering, Mutating, and Fan-Out

Returning `[]Message` instead of `(Message, bool, error)` from `Transform.Apply` felt slightly odd at first, because the simplest transform (`contains`) only filters. But it collapses three separate jobs into one contract:

- **0 messages:** drop / filter the message
- **1 message:** pass through or reshape in place
- **N messages:** split one input into multiple downstream records

On top of that contract sit three built-in transforms:

- **`contains`** — filters messages matching a substring.
- **`json_remap` (`transforms/jsonremap`)** — remaps dotted JSON fields (`fields`), injects static values (`set`), removes fields (`drop`), promotes fields into `msg.Headers` (`headers`) or `msg.Key` (`key`), and optionally keeps unmapped fields (`keep_unmapped`). It decodes with `json.Number` so 64-bit order IDs don't quietly get rounded by `float64` (nothing ruins a billing reconciliation faster than IEEE 754 rounding the last two digits of an invoice).
- **`route` (`transforms/route`)** — inspects a JSON field (`field`) or existing header (`source_header`), applies `rules`, and stamps a routing label onto `header` (default `"route"`), with optional `default` fallback or `drop_unmatched: true`.

There is one catch that trips people up almost immediately when they combine filtering with durable brokers: **dropping a message is still successful processing**.

In `core/pipeline.go`, when a transform chain filters a message down to zero items, `handleMessage` returns `nil` early:

```go
// Early exit when all messages were filtered out; caller still acks nil.
if len(current) == 0 {
	return nil
}
```

Forget that, and a Kafka consumer group politely stalls at that offset for eternity while SQS cheerfully redelivers the message you explicitly ignored after every visibility timeout. Brokers have very long memories.

## Conditional Fan-Out and Micro-Batching

Real pipelines rarely live in a clean `1 → 1` world. Often you want billing events going to one sink, failed orders to an alert stream, and an untouched audit copy written somewhere else.

In `core/fanout.go`, configs can replace `sink` with a `sinks` array to deliver concurrently to multiple destinations. Omit `when` to broadcast to a sink, or set `"when": { "route": "billing" }` to match headers using AND semantics. You can try the full `json_remap → route → fan-out` pipeline locally without Docker (`examples/stdin-remap-route-fanout.json`):

```bash
printf '{"order_id":1,"status":"paid","total":49}\n{"order_id":2,"status":"failed","total":12}\n' \
  | go run ./cmd/bridge -config examples/stdin-remap-route-fanout.json
```

For throughput, sinks can optionally implement `core.BatchSink` when `"batch": { "size": 10, "flush_interval": "100ms" }` is configured:

```go
type BatchSink interface {
	WriteBatch(ctx context.Context, msgs []Message) error
}

type BatchError struct {
	Errors map[int]error // 0-based indices of failed entries
}
```

SQS (`SendMessageBatch`, auto-chunked at SQS's 10-message limit), Kafka (`ProduceSync`), and Redis Streams all implement `BatchSink`. Returning `*core.BatchError` lets the pipeline ack every message that succeeded in the batch immediately — so **only the failed indices** get retried or sent to the DLQ, instead of punishing nine innocent messages because message #4 tripped over a transient error.

## The Hard Part: Delivery Guarantees Across Very Different Brokers

On `stdin → stdout`, every message is fire-and-forget. The moment you wire up real brokers, the abstraction meets reality — and reality brings five slightly different opinions about what "acknowledged" means:

- **Kafka (`franz-go`):** a partitioned commit log with auto-commit explicitly disabled (`kgo.DisableAutoCommit()`). Offsets only commit via `CommitRecords` when `err == nil`.
- **AWS SQS (AWS SDK v2):** messages hide during a visibility timeout and only vanish when `DeleteMessage` runs on `err == nil`. On failure, doing nothing lets SQS redeliver automatically once `visibility_timeout` expires.
- **Redis Streams (`go-redis`):** consumer groups via `XReadGroup`, calling `XAck` only on `Ack(nil)`, plus `XAdd` with optional `max_len`.
- **RabbitMQ (`amqp091-go`):** manual `Ack` on success and `Nack(requeue)` on failure, with optional queue declaration and persistent delivery.
- **NATS (`nats.go`):** subject pub/sub with optional `queue_group` and header/key/ID propagation.

`msgbridge` keeps `core` blissfully ignorant of offsets, receipt handles, and delivery tags by attaching an unexported callback directly to `core.Message`:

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

### The `Ctrl+C` Betrayal

Here's a subtle bug that loves showing up right during a rolling deploy:

The pipeline reads a message, successfully writes it to the sink, and *right then* the parent context gets canceled because Kubernetes wants its pod back. If the `Ack` callback reused that canceled `ctx`, `CommitRecords` or `DeleteMessage` would immediately fail — guaranteeing a duplicate delivery on restart even though the write already landed.

Ack callbacks sidestep this by minting a fresh, short-lived timeout context:

```go
// Use a fresh short-lived context so a message already written to the
// Sink still commits its offset even if the pipeline is shutting down.
commitCtx, cancel := context.WithTimeout(context.Background(), commitTimeout)
defer cancel()
```

Five seconds is plenty to finish an ack that already earned its keep.

### Broker Translation Quirks Worth Knowing

"Any-to-any" doesn't mean broker semantics magically flatten out. A few translation rules live right inside the connectors:

- **Deterministic Kafka IDs:** Kafka records don't carry a built-in UUID, so the source synthesizes `msg.ID` as `<topic>-<partition>-<offset>`.
- **SQS FIFO queues:** When a queue URL ends in `.fifo`, the SQS sink maps `msg.Key` (or a fallback `message_group_id`) to `MessageGroupId`, and `msg.ID` to `MessageDeduplicationId`.
- **SQS attribute limits:** SQS rejects empty string attribute values and caps `MessageAttributes` at 10 per message, so the sink silently skips empty values and stops at 10 — polite defensive coding against an API that will happily reject your whole message over an empty header.
- **Lossless JSONL payloads:** Because `Payload` is `[]byte`, Go's JSON encoder base64-encodes it. The first time you `cat output/errors.jsonl`, it looks mildly suspicious, right until you remember binary payloads like Avro or Protobuf survive disk round-trips without turning into mojibake.

## Staying Predictable When Things Catch Fire

Every reliability control in `PipelineConfig` is optional (omitting them keeps simple sequential defaults: 1 attempt, no DLQ, concurrency 1, `30s` shutdown timeout), with readable JSON/YAML `Duration` strings like `"200ms"` or `"30s"` validated upfront by `cfg.Validate()`:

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

Four small choices keep failure modes boring (the highest compliment in distributed systems):

- **Equal-jitter retries + `msg.Clone()`:** Transform and sink errors retry with exponential backoff in `[delay/2, delay)`. Each attempt runs on `msg.Clone()` (copying headers via `maps.Clone` and cloning the payload slice), so a transform that mutates attempt #1 never poisons attempt #2 or the copy headed to the DLQ.
- **Poison-pill isolation:** When retries run out and a `dlq` sink is configured, the original unmutated message is written to the DLQ with `dlq.error`, `dlq.attempts`, `dlq.pipeline`, and `dlq.timestamp` headers — and the source receives `Ack(nil)` so one malformed record can't hold the entire queue hostage. If the DLQ write *also* fails (or no DLQ is configured), the source receives `Ack(err)` and the pipeline stops rather than silently eating data.
- **Bounded concurrency with thread-safe sinks:** A shared worker pool processes up to `concurrency` messages through a bounded `buffer_size` channel, and both `file` and `stdout` sinks synchronize writes (and `file.Close`) with a `sync.Mutex` so concurrent lines don't interleave into abstract art.
- **Two-context graceful drain:** `Pipeline.Run` splits cancellation into `readCtx` and `workCtx` (`context.WithoutCancel(ctx)`). On `SIGINT`/`SIGTERM`, reading stops immediately (nacking any message not yet handed to a worker) while in-flight workers keep finishing transforms, retries, sink/DLQ writes, and acks up to `shutdown_timeout`. If the drain timer runs out, `workCtx` cancels and unfinished messages are nacked for redelivery.

### Inspecting and Replaying Dead Letters

Dumping poison pills into a JSONL file is great right until someone has to actually replay them at 2 a.m. `msgbridge` ships a companion replay tool (`cmd/replay/` + `replay/`) with a local web UI and HTTP API for inspecting, filtering, and replaying JSONL DLQ records to any registered sink — stripping `dlq.*` headers by default so replayed messages don't show up downstream wearing old error tags:

```bash
go run ./cmd/replay -dlq output/orders-dlq.jsonl -config examples/kafka-to-sqs.json -addr 127.0.0.1:8080
```

## YAML Configs and Prometheus Without Polluting `core/`

Two other pieces prove the zero-dependency boundary was worth defending:

- **YAML outside `core/` (`configloader/`):** Pass `.yaml`/`.yml` or `.json` to `-config` (such as `examples/redis-to-rabbitmq.yaml` or `examples/nats-to-stdout.yaml`). `core`'s own loader stays pure stdlib JSON.
- **Observability behind a tiny hook (`core/metrics.go` + `observability/prometheus/`):** `core` defines only a 6-method `Metrics` interface and a `NoopMetrics` default (`IncProcessed`, `IncDLQ`, `IncFailed`, `IncRetried`, `ObserveDuration`, `ObserveBatchSize`). Passing `-metrics-addr :9090` plugs in Prometheus and exposes `/metrics` and `/healthz`:

```bash
go run ./cmd/bridge -config examples/redis-to-rabbitmq.yaml -metrics-addr :9090
```

No global registries, no Prometheus imports inside `core/`, and no surprise side effects when embedding the pipeline in another Go service.

## Testing Without Spinning Up Half a Cloud

Local end-to-end testing uses Docker Compose with Kafka in KRaft mode (`apache/kafka:3.9.0`) and LocalStack for SQS, plus optional Redis, RabbitMQ, and NATS containers via `docker compose --profile extras up -d`.

Unit tests, however, shouldn't require a container runtime just to prove an offset didn't commit on error. Each broker connector hides behind a tiny unexported interface covering only the SDK methods it actually calls. All **46 unit tests** across `core`, `connectors`, `transforms`, `configloader`, `observability/prometheus`, and `replay` run in milliseconds with `go test -race ./...` — covering ack-on-filter, nack-on-failure, equal-jitter retry cloning, DLQ routing, partial batch errors, graceful drain, JSON remapping, conditional fan-out, YAML loading, metrics recording, and DLQ replay.

## Real-World Scenarios Where It Fits

You don't need a sprawling platform team to hit a problem where a small, config-driven bridge pays for itself:

- **Decoupling a Kafka core from serverless AWS workers (`kafka → sqs`):** Let Lambda or ECS consumers use native IAM permissions and built-in queue triggers instead of handing every microservice VPC peering, SASL credentials, and Kafka client upgrades just to read one topic.
- **Replaying or backfilling queues (`sqs → kafka`):** Drain an SQS queue or incident DLQ into a dedicated topic while preserving `MessageGroupId` as the Kafka key, message attributes as headers, and `SentTimestamp` as the timestamp.
- **Cross-broker migrations without big-bang cutovers:** Producers and consumers almost never deploy in lockstep. Bridging old and new transports lets teams migrate on their own schedule instead of playing deployment chicken.
- **Local debugging and fixture capture:** Tap Kafka, SQS, Redis, RabbitMQ, or NATS straight into `stdout` or a JSONL file to capture real payloads, inject test lines from `stdin`, or filter down to one troublesome order ID with `contains`.
- **Tiny sidecar or edge forwarding:** Compiled as a static `CGO_ENABLED=0` binary inside a distroless nonroot image, `msgbridge` fits cleanly beside an existing service — handy when standing up a full JVM-based Kafka Connect cluster just to move one topic feels like renting a freight train to deliver a postcard.

## Honest Tradeoffs

No architecture is free, and pretending otherwise just sets up future debugging pain:

- **Ordering vs. concurrency:** Setting `concurrency > 1` boosts throughput across a bounded worker pool, but gives up strict per-message ordering. On a fatal error (like a failed DLQ write), already-queued messages are nacked immediately rather than hammering a struggling sink.
- **DLQ headers meet broker limits:** Writing to an SQS DLQ adds 4 `dlq.*` headers that count toward SQS's 10-attribute cap. When upstream messages carry lots of headers, a JSONL `file` DLQ is usually safer — and pairs straight with `cmd/replay`.
- **At-least-once duplicates on partial fan-out:** If a transform splits 1 message into 3 (or `sinks` fans out to multiple destinations) and one downstream write fails after retries, the writes that already landed stay landed while the source message gets DLQ'd or redelivered. Downstream consumers still need to be idempotent.
- **Simplicity over peak throughput:** The Kafka source commits offsets *per message* rather than in batches, and flattens duplicate Kafka header keys into a `map[string]string` (last key wins).
- **When *not* to use it:** If you need schema-aware CDC from Postgres, massive horizontally scaled throughput, or fully managed connectors with zero ops, reach for Kafka Connect, Debezium, Vector, or AWS EventBridge Pipes. `msgbridge` shines in the smaller, sharper gap where you want a transparent Go binary you can read end-to-end and actually trust during an incident.

The code, Docker Compose stack, example JSON/YAML configs, and release artifacts are on GitHub at [github.com/thehvshah97/msgbridge](https://github.com/thehvshah97/msgbridge).
