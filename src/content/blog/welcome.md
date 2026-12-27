---
title: "Hello, World (Draft Template)"
description: "An example post showing how Markdown blog entries work on this site."
pubDate: 2026-12-27
tags: ["meta", "astro"]
draft: true
---

This is a **draft template** so you can see how easy it is to publish a blog post later.

To publish your first article:

1. Create a new `.md` file in `src/content/blog/`, e.g. `my-first-post.md`.
2. Add frontmatter at the top (`title`, `description`, `pubDate`, `tags`, and `draft: false`).
3. Commit and push to `main` — GitHub Actions builds and publishes it automatically.

```bash
npm run dev
```

When `draft` is set to `true`, the post is automatically excluded from the live `/blog` page and production build routes.
