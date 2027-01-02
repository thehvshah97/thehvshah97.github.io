---
title: "Agentic Coding Skills: Better Habits for You, One Standard for Your Team"
description: "Why I built agentic-coding-skills—and how portable SKILL.md workflows do two distinct jobs: sharpening how you work through hard engineering tasks, and standardizing team outputs like making every pull request look the same."
pubDate: 2026-12-29
tags: ["ai-agents", "developer-experience", "workflow", "code-review", "tooling"]
draft: false
---

If you use AI coding agents every day, you have probably written the same prompt fifty times: *"Don't jump into code yet, ask me about edge cases first."* Or *"Run the tests after editing and tell me what actually passed."* Or *"Write a concise PR description with a verification section, not a diary of every file you touched."*

And if you work on a team, that repetition multiplies. Five engineers using four different tools produce five completely different pull requests, five different debugging habits, and five different definitions of "done."

That is why I built [**agentic-coding-skills**](https://github.com/thehvshah97/agentic-coding-skills): a portable collection of **14 modular `SKILL.md` workflows** designed to work across **Antigravity**, **Claude Code**, **OpenAI Codex**, and **Cursor**.

While putting the repo together, I realized a skill isn't just "a saved prompt." For me, agentic coding skills actually solve **two different problems**:

1. **Helping *you* get better at something** — turning disciplined engineering habits into a repeatable loop you don't skip when you're moving fast.
2. **Standardizing a workflow across a team** — turning informal conventions (like how pull requests are authored) into something consistent, so every artifact looks and reads the same.

Those two jobs are related, and both fit cleanly into the exact same Markdown folder format.

---

## Job 1: Skills That Make *You* Better at the Craft

Left to its defaults, an AI coding agent optimizes for looking helpful quickly. Ask it to fix a bug and it immediately edits a file. Ask it to build a feature and it starts scaffolding before anyone agrees on edge cases. Ask it if it's done and it happily says *"everything should work now!"*

That's fine for a throwaway script. It's a terrible habit for real software engineering.

A good personal skill acts like a calm senior partner sitting beside you. It doesn't just generate output faster — it **forces a better sequence of steps** so the discipline rubs off on you, too.

A few examples from the repo that fit this bucket:

- **`assumption-grilling`:** Interviews you *before* planning or coding to surface hidden assumptions, edge cases, conflicts, and explicit non-goals. It ends with an **Assumptions & Decisions Brief** instead of silent guesses baked into your first commit.
- **`systematic-debugging`:** Enforces a `reproduce → isolate → hypothesize → fix → verify` loop before touching code. When you're tempted to shotgun three edits at once, it pulls you back to evidence.
- **`test-driven-development` & `safe-refactoring`:** Keeps changes in small, test-verified steps — red–green–refactor for new behavior, behavior-preserving increments for cleanups.
- **`performance-profiling` & `security-audit`:** Pushes you to baseline and measure before optimizing, or walk through a structured threat-and-secrets checklist instead of eyeballing code.
- **`verification-before-done`:** A strict pre-handoff gate built around one rule: **evidence before claims**. A test run *before* your last edit doesn't count. Every claim (*"tests pass"*, *"build succeeds"*) needs fresh command output and exit-code honesty — and anything you *couldn't* verify gets called out explicitly.

The same pattern extends to specialized companion tools I built alongside the repo:

- **`jobfit`** (standalone or paired with the [**jobfit**](https://github.com/thehvshah97/jobfit) CLI/MCP server — see [how I built it](/blog/building-jobfit)): runs zero-hallucination job-search triage, ID-based resume tailoring, 3-pass AI review with a single-update cap, seniority checks, and honest skill-gap reporting against a master `experience.yaml` bank.
- **`uml-class-studio`** (standalone or paired with the [**UML Class Studio**](https://github.com/thehvshah97/uml-class-studio) web app): generates grounded Mermaid `classDiagram`s, importable `diagram.json` files, legacy CSV exports, and optional Java/TypeScript skeletons — either for an existing codebase (*as-is* architecture) or for proposed changes (*before/after* and annotated diff diagrams).

`uml-class-studio` actually bridges both jobs at once: it helps *you* read unfamiliar code and think through coupling before writing a line, and it gives a *team* a repeatable diagram format for ADRs and pull requests.

The subtle benefit here isn't automation. It's **skill building**. Use `assumption-grilling` or `systematic-debugging` enough times and you start catching missing constraints and sloppy verification on your own, even without an agent open.

---

## Job 2: Skills That Standardize a Team

The second use case is where skills become leverage for an entire engineering org — not just one developer.

Take **PR authoring**. On almost every team I've seen, pull requests end up reflecting whoever happened to open them at 5 p.m.:

- One PR is titled `fix stuff` with a blank description.
- Another pastes a three-page narration of every file in the diff.
- Another forgets to mention whether tests ran or if a migration is safe to roll back.
- Another quietly bundles an unrelated refactor next to a production bug fix.

Most teams try to solve this with a `.github/pull_request_template.md`. Templates help a little, but they are **passive**. They give you empty headings to stare at — which people routinely delete, rush through, or fill with `N/A`.

### Turning a Passive Template into an Active Workflow: `pr-authoring`

With [`pr-authoring`](https://github.com/thehvshah97/agentic-coding-skills/tree/main/skills/pr-authoring), the team standard stops being a static form and becomes an active pre-PR checklist that runs right where the code was written:

1. **Audit the diff and branch scope** — runs `git status`, `git log main..HEAD --oneline`, and `git diff main...HEAD --stat` to strip stray debug logs and unrelated edits, and flags oversized or mixed-concern PRs that should be split.
2. **Match repository conventions** — checks existing PR templates, contributing guides, and Conventional Commit title style (`fix(webhooks): ...`).
3. **Run local verification & self-review** — executes tests, linters, and builds for touched areas, then reads the diff like a reviewer looking for risky edges or missing tests.
4. **Write a uniform, high-signal PR description** — follows the repo's template if one exists, otherwise uses [`references/pr-template.md`](https://github.com/thehvshah97/agentic-coding-skills/blob/main/skills/pr-authoring/references/pr-template.md) with [`references/example-pr.md`](https://github.com/thehvshah97/agentic-coding-skills/blob/main/skills/pr-authoring/references/example-pr.md) as a concrete bar for quality.
5. **Open or update the PR (only when asked)** — avoids surprise pushes and reports the URL, CI status, and open items.

Here is what the actual example PR description in the repo looks like:

```markdown
**Title:** `fix(webhooks): deduplicate concurrent Stripe event deliveries`

## Summary

Fixes duplicate webhook processing when Stripe retries the same event within
a second across multiple worker replicas. Closes #218.

## Key Changes

- Added a unique constraint on `webhook_events.provider_event_id` via an
  additive migration.
- Returned `200 OK` on duplicate inserts instead of raising an unhandled `500`.

## Why This Approach

Enforced deduplication at the database constraint level rather than using an
in-memory or Redis lock so concurrent replicas stay consistent without adding
extra infrastructure or lock-expiry edge cases.

## How to Review

1. Start with the migration to confirm it is non-blocking.
2. Check the insert/conflict handler in `webhooks/handler.py`.
3. Verify the concurrent retry test in `tests/test_webhooks.py`.

## Verification

- [x] `pytest tests/test_webhooks.py` — 14 passed (includes concurrent retry regression test).
- [x] `ruff check webhooks/` — clean.
- Not verified against live Stripe webhook retries (will smoke test in staging).

## Rollout, Risks & Follow-ups

- **Risk / Blast radius**: Low — additive index built concurrently; no existing rows conflict.
- **Migration / Rollback**: Safe to roll back app code without dropping the unique index.
- **Out of scope / Follow-ups**: Adding a dead-letter dashboard for failed events (#224).
```

Now imagine **every PR on your team** following that exact shape — whether it came from a staff engineer, someone who joined two weeks ago, or someone using a completely different AI coding tool.

Reviewers don't waste mental energy figuring out how each author structures their notes. You know *where* the problem statement lives, *why* the tradeoff was chosen, *which order* to read the diff, *what commands* actually ran, and *what wasn't verified*.

PR authoring is just the most obvious example. Several other skills in the catalog do the same standardization work across a team:

- **`code-review`** — uniform review signal focused on correctness, regressions, security, and tests instead of nitpicks.
- **`git-workflow`** — consistent staging, atomic commits, and safe conflict resolution.
- **`architecture-planning`** — repeatable technical designs and ADRs via `references/adr-template.md`.
- **`scope-slicing`** — breaking large features into comparable vertical slices with explicit MVP cut lines.

Commit those folders into the repository (for example under `.agents/skills/`), and your team's engineering standards ship *with the code*.

---

## One Portable Format, Kept Honest by CI

Every skill in the repo is just a self-contained folder with plain Markdown and YAML frontmatter:

```text
agentic-coding-skills/
├── scripts/
│   └── validate_skills.py     # Zero-dependency skill validator
├── templates/
│   └── skill-template/
│       └── SKILL.md           # Starter template for new skills
└── skills/
    └── <skill-name>/
        ├── SKILL.md           # Required instructions + YAML frontmatter
        └── references/        # Optional detailed checklists/templates
```

Two design choices made this much easier to maintain:

- **Keep `SKILL.md` concise; push bulk into `references/`.** The main file stays focused on the procedure and guardrails, while checklists, schemas, PR templates, and worked examples live in `references/` and are linked with relative paths. Agents stay focused instead of wading through walls of text on every activation.
- **One source of truth across tools.** Copy the folder into a repo for team standardization (`.agents/skills/` for Antigravity/Codex, `.claude/skills/` for Claude Code, `.cursor/skills/` for Cursor), or symlink globally (`ln -s`) on your own machine so pulling updates once refreshes every tool.

And because broken links and malformed frontmatter silently break skill discovery, a tiny Python 3 stdlib-only script (`scripts/validate_skills.py`) runs on every push and PR via GitHub Actions. It verifies that:

- every folder under `skills/` contains a `SKILL.md`,
- YAML frontmatter defines non-empty `name` and `description` fields,
- `name` is unique, lowercase kebab-case, and matches its folder name, and
- local relative Markdown links inside `SKILL.md` actually resolve to files.

---

## Honest Tradeoffs (What Skills Won't Fix)

Skills are lightweight and genuinely useful, so it's worth being honest about where their edges are:

- **They don't replace team agreement.** If half your team wants terse PRs and the other half wants detailed ADRs, writing a `SKILL.md` just automates the argument. Agree on the standard first, *then* encode it.
- **They aren't enforcement.** CI, branch protection, linters, and tests enforce hard guarantees. Skills guide the *process* and make doing the right thing the easy default.
- **Bloated skills get ignored.** Copying your entire internal wiki into a single `SKILL.md` wastes context and dilutes the steps that matter. Keep procedures crisp and move bulky reference material into `references/`.
- **Don't install fourteen at once.** Start with two: one skill for a habit *you* want to sharpen (like `verification-before-done` or `systematic-debugging`), and one skill for an artifact your *team* wants to standardize (like `pr-authoring`).

---

## Try It Yourself

The full catalog, per-tool install guide (`INSTALL.md`), starter template, and validator are on GitHub at [github.com/thehvshah97/agentic-coding-skills](https://github.com/thehvshah97/agentic-coding-skills).

To drop all 14 skills into a project using `.agents/skills/` (or copy just `skills/pr-authoring` to try the team-standardization side first):

```bash
mkdir -p /path/to/your-project/.agents/skills
cp -R skills/* /path/to/your-project/.agents/skills/

# Verify structure, frontmatter, and relative links
python3 scripts/validate_skills.py
```

If you start with just one skill, try `pr-authoring` on your next branch — once every PR in your team's queue follows the same clean structure, it's hard to go back.
