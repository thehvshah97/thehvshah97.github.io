# thehvshah97.github.io

Personal portfolio & resume website for **Harshit Viren Shah**, built with [Astro](https://astro.build) and deployed to GitHub Pages via GitHub Actions.

## Local Development

```bash
npm install
npm run dev
```

Build the production site into `dist/`:

```bash
npm run build
npm run preview
```

## Updating Content

- **About, Experience, Projects, Education, Skills, Links:** Edit `src/data/resume.ts`.
- **Direct Resume PDF Download (optional):** Drop your PDF at `public/resume.pdf` and swap the **Print / Save PDF** button in `src/pages/index.astro` for `<a href="/resume.pdf" download class="btn btn-secondary">Download Resume</a>`.

## Adding a Blog Post

Create a new Markdown file in `src/content/blog/` (see `src/content/blog/welcome.md` for a template):

```md
---
title: "Your Post Title"
description: "Short summary shown on the blog index."
pubDate: 2027-01-15
tags: ["cloud", "aws"]
draft: false
---

Write your post in Markdown here.
```

Push to `main` and `.github/workflows/deploy.yml` builds and publishes the site automatically.

## First-Time GitHub Pages Setup

In your GitHub repository: **Settings → Pages → Build and deployment → Source → GitHub Actions**.
