---
title: "Why I Built jobfit: A Zero-Hallucination Job Search Engine, MCP Server, and Command Center"
description: "How ID-based resume selection, a 3-pass AI review, a hard-capped single refinement round, a zero-dependency MCP server, and a local Command Center UI turn messy job tailoring into a grounded, auditable pipeline."
pubDate: 2027-01-02
tags: ["python", "ai-agents", "mcp", "developer-tools", "architecture"]
draft: false
---

Most "AI resume tailors" make the exact same mistake: you paste a job description, you paste your resume, and the model cheerfully hands back a polished PDF that claims you led Kubernetes migrations you've never touched, bumped revenue by an invented percentage, and probably suggests emailing `recruiter@company.com` on pure vibes.

That's not tailoring. That's an interview trap waiting to happen.

I built [**jobfit**](https://github.com/thehvshah97/jobfit) to solve the problem the other way around: **one structured master experience bank (`experience.yaml`), zero fabricated bullets, and explicit gap reporting instead of polite fiction**. Over a couple of iterations it grew from a simple CLI into an end-to-end local workbench with a three-pass AI review engine, a hard-capped single update round, a zero-dependency MCP server for coding agents, and a local Command Center UI.

---

## The Core Invariant: Select by ID, Never Rewrite From Scratch

Every summary variant, skill, role, bullet point, project, education entry, and achievement in `experience.yaml` must carry a **globally unique ID** (enforced by Pydantic in `jobfit validate`).

When `jobfit` tailors a resume for a job posting, neither the deterministic matcher nor an LLM is allowed to author resume bullet text. They only **return existing IDs**:

- `build_resume_payload()` resolves each selected ID straight from `experience.yaml` and copies the verbatim text.
- If an LLM returns an unknown ID—or an ID of the wrong kind (e.g., passing a `skill` ID where a `project_bullet` is expected)—`select_items()` strips it automatically and records it in `rejected_ids`.
- Missing requirements go into an explicit **Honest Gaps** list rather than disappearing into vague buzzwords.

For prose artifacts that *do* get drafted (`cover_letter.md`, `cold_email.md`, and optional LLM plain-text rewrites during review), `verify_bundle()` runs a provenance pass checking three invariants:

1. **Zero unknown IDs** referenced anywhere in the selection or draft `source_ids`.
2. **Zero unverified numbers** (percentages, currencies, multipliers, durations, or multi-digit metrics not already present in the selected source facts, dates, or JD).
3. **Zero gap terms falsely claimed** from the missing must-have list.

Outreach contacts follow the same rule: emails are extracted verbatim from the JD (tagged with `source: jd_text`) or fetched via optional BYOK Hunter.io lookup only when you already know the person's full name and company domain. Never guessed patterns.

---

## Three-Pass AI Review & The Single-Update Hard Cap

Preventing hallucination tells you a resume isn't *lying*. It doesn't tell you whether an ATS parser will choke on it, whether you wrote `Postgres` where the JD asks for `PostgreSQL`, or whether a hiring manager will skim past it in six seconds.

So `jobfit review` (and `jobfit run`) runs three structured audit passes:

1. **Strict ATS Parse Audit:** parses plain text into JSON (`contact_info`, `skills`, `experience`, `education`, `certifications`) without inferring missing fields, and flags parsing hazards like tables, tab columns, emojis/icons, truncated lines, or missing standard headings.
2. **JD Comparison & Synonym Alignment:** returns matched hard skills, synonyms that should adopt the exact JD phrasing, and missing requirements under a separate `Gaps` list.
3. **Two-Pass Review (ATS + Hiring Manager):** produces a `0–100` match score, unreadable sections, missing evidence, generic/overclaimed flags, and a plain-text rewrite using only facts already present—which is immediately checked for unverified numbers.

Even offline (`--provider local`, zero API keys), `jobfit` runs deterministic ATS hazard checks, synonym phrasing suggestions, and writes a pre-filled `ai_review_prompts.md` prompt pack you can paste into any assistant.

### Why only *one* update round?

An unbounded "review → rewrite → review → rewrite" loop is how automated resume tools drift into keyword stuffing and hallucination. `jobfit run` enforces **`MAX_UPDATE_ROUNDS = 1`** structurally:

- It builds an initial bundle, reviews it, and computes a `0–100` score.
- It gets **exactly one** zero-hallucination update pass to pull in stronger unselected bullets/projects from `experience.yaml`, promote matched skills, align exact phrasing for verified synonym pairs, or run one ID-validated LLM re-selection pass.
- It keeps the updated version **only** if verification passes and the score does not regress—then writes a per-job `summary.md` with the apply link, cleaned JD, score delta, missing impact points, and an **`APPLY` / `MAYBE` / `SKIP`** recommendation.

---

## What Real ATS Data Immediately Broke

Running the pipeline against real Greenhouse and Lever postings surfaced five sharp edge cases that toy fixtures never catch:

1. **Applying *to* Stripe flagged `"Stripe"` as a missing skill.** Because `stripe` lived in the payment-skill vocabulary, the cover letter naturally said *"at Stripe"*, which triggered a false `gap_terms_claimed` verification failure. Fix: ignore the hiring company's own name when extracting skill gaps.
2. **Double-escaped HTML in job descriptions.** Greenhouse descriptions arrived as `&lt;p&gt;` and `&amp;nbsp;`, turning `summary.md` into unreadable markup. Fix: unescape twice and convert HTML structure cleanly into readable plain text and bullet lists.
3. **Recruiting roles matching engineering searches.** A query for Field/Backend roles pulled in `Sr. Recruiter, GTM – Field Engineering (Contract)` at `100%` pre-score because the JD mentioned every engineering keyword. Fix: filter non-engineering title terms (`recruiter`, `talent acquisition`, `account executive`, `counsel`, etc.) unless you explicitly search for them.
4. **78-skill resume bloat.** Dumping every skill in `experience.yaml` diluted focus for specialized roles. Fix: prioritize JD-matched skills first and cap tailored resumes via `--max-skills` (default `24`, `0` for unlimited).
5. **Years-of-experience blindness.** A Staff role asking for `12+ years` scored `77/100 APPLY` on skills alone for a `5.3`-year profile. Fix: merge non-overlapping experience intervals from `experience.yaml`, extract role-level year requirements (ignoring single-tool lines like *"3+ years with Go"*), flag seniority stretches explicitly, and downgrade `APPLY` to `MAYBE`.

Typst 1-page PDF auto-fit also now records every trimmed bullet, project, or achievement in `gap_report.md` and `summary.md`, so nothing disappears silently.

---

## Zero-Dependency MCP Server + Agent-in-the-Loop Review

One practical gap stood out during testing: if you already work inside an AI coding agent (Antigravity, Claude Code, Cursor, T3 Code), you shouldn't need to manage a separate `GEMINI_API_KEY` just to run high-quality resume reviews.

So I added a **pure-stdlib stdio MCP server** (`jobfit mcp`, JSON-RPC 2.0 / MCP `2024-11-05`) with zero extra pip dependencies and seven tools:

- `validate_profile`, `search_jobs`, `list_applications`, `run_pipeline`, `review_resume`
- **`prepare_agent_review` & `apply_agent_review`** (also exposed as `jobfit review-prep` / `jobfit review-apply`)

In agent-in-the-loop mode, `jobfit` hands the host agent the resume, cleaned JD, three exact prompts, and expected JSON schema; the host agent evaluates them directly; and `apply_agent_review` validates the output, checks any rewrite for unverified numbers, and updates `review_report.md` and `summary.md`. CLI commands (`search`, `run`, `review`) also support `--json` for scripts.

---

## The Localhost Command Center (`jobfit serve`)

Reviewing thirty `summary.md` files in an editor gets old fast. Rather than pulling in Node, React, or FastAPI just for a local dashboard, `jobfit serve` runs a **zero-build single-page app** on Python's standard `ThreadingHTTPServer`, bound strictly to `127.0.0.1`.

*(All screenshots below use the fictional `examples/experience.yaml` sample profile—no personal data.)*

### Command Center Inbox
A split-pane Precision Obsidian interface with company monogram avatars, an SVG radial score ring, an **experience fit ruler**, a two-column matched vs. missing skill matrix, collapsible JD drawer, and keyboard-first triage (`j`/`k` navigate, `a` mark Applied, `x` Archive, `o` open apply URL, `/` or `⌘K` search).

![jobfit Command Center Inbox](/images/projects/jobfit/inbox.png)

### Paper-Framed Resume Preview
HTML preview renders cleanly on a matte desk canvas with toggles for **PDF Embed** and **Open PDF ↗**, sitting right beside Cover Letter, AI Review, Cold Email, Gap Report, and pre-filled Prompts tabs.

![jobfit Paper-Framed Resume Preview](/images/projects/jobfit/resume-preview.png)

### Kanban Pipeline Board
A four-column board (`New`, `Applied`, `Interview`, `Rejected / Archived`) backed locally by `applications/tracker.json`, plus a **Jobs** tab to browse `jobs.json` and trigger one-click pipeline runs.

![jobfit Kanban Pipeline Board](/images/projects/jobfit/board.png)

Two quiet security details worth noting: `/files/` enforces strict `resolve().is_relative_to(out_root)` path-traversal checks, and all dynamic JD/resume text and Markdown rendering go through safe DOM APIs (`textContent`, never `innerHTML`) so a hostile job posting can't inject scripts.

---

## Where It Stands

- **26 passing tests** covering schemas, ID stripping, metric/gap verification, company-name exclusion, HTML cleanup, seniority detection, autofit trim reporting, skills capping, MCP RPC handshake, agent-in-the-loop review, and dashboard traversal guards.
- Personal files (`experience.yaml`, `companies.yaml`, `jobs.json`, `applications/`, `.env`) remain gitignored at the root, backed by `.github/CODEOWNERS` and branch protection on `main`.
- Check out the full source and MCP config snippet at [**github.com/thehvshah97/jobfit**](https://github.com/thehvshah97/jobfit).
