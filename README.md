# samuele.lol

Minimal dual-theme personal portfolio built with Hugo, semantic HTML5, and vanilla CSS/JS.

All homepage copy is read from [`data/profile.yaml`](data/profile.yaml). Design tokens live in [`DESIGN.md`](DESIGN.md).

## Prerequisites

- **Hugo Extended** v0.158+ (verified on v0.172.3; uses modern `layouts/_partials/`, `locale`, and `hugo.Data`)
- **Bun** 1.4.4+ (for YAML verification)
- **Python** 3.10+ (stdlib only, for design contrast checks)
- **`design.md` CLI** (`design.md` on `PATH`, for token lint/export)

## Development & Build

```sh
# Local dev server
hugo server -D --disableFastRender

# Production build (outputs to public/)
hugo --gc --minify
```

Build outputs include:
- `public/index.html` and `public/404.html`
- `public/writing/index.html` and `public/writing/index.xml`
- `public/writing/<slug>/index.html` and `public/writing/<slug>/index.md` (when posts exist)
- `public/sitemap.xml`, `public/robots.txt`, and `public/index.xml`
- `public/llms.txt` (generated from `hugo.Data.profile` and published writing)

## Writing

Add Markdown articles under `content/writing/<slug>.md` with YAML frontmatter:

```yaml
---
title: Your Article Title
date: 2026-12-19
description: Concise one-line summary for archive, meta tags, and llms.txt.
tags:
  - hugo
  - systems
draft: false
---
```

Notes:
- Keep unpublished sensitive drafts out of Git history (do not commit `draft: true` files containing private material).
- Fenced code blocks use Hugo's build-time Chroma highlighter (`noClasses = false`) styled for both light and dark modes in `assets/css/main.css` with zero client-side highlighting JS.
- When zero published posts exist, the homepage hides the `writing` nav link and preview section, and `/writing/` shows a minimal empty state.

## Verification

Run from the repository root:

```sh
design.md lint DESIGN.md
python .agents/skills/verify-design/scripts/check_design.py DESIGN.md
bun .agents/skills/verify-yaml/scripts/check_yaml.ts
hugo --gc --minify
```

(On macOS/Linux, substitute `python3` if `python` is unavailable.)

## Cloudflare Workers Static Assets

This site targets **Cloudflare Workers + Workers Static Assets** via Cloudflare CLI (`cf` 1.0):

- **Config:** [`cloudflare.config.ts`](cloudflare.config.ts) (assets-only Worker, `htmlHandling: "auto-trailing-slash"`, `notFoundHandling: "404-page"`, custom domain `samuele.lol`).
- **Headers:** [`static/_headers`](static/_headers) is copied to `public/_headers` with conservative security headers and immutable caching for fingerprinted `/css/*`, `/js/*`, and optional `/fonts/*`.
- **Build command:** `hugo --gc --minify`
- **Build output directory:** `public`
- **Environment variable:** `HUGO_VERSION` = `0.172.3` (or current Extended release)

> Note: `cloudflare.config.ts` does not accept `assets.directory`. When deploying with `cf` 1.0, supply `./public` as the static asset source (via `cf init` / Build Output v1 / Workers Builds), and note `cf` requires Node.js LTS (not Bun) to load `cloudflare.config.ts`. Install `cf` with `npm install --global cf@latest`, sign in with `cf auth login`, and preview/deploy only when ready (`cf deploy --dry-run` / `cf deploy`).

## Forking

Edit `data/profile.yaml` with your own profile, links, experience, projects, and education, and update `baseURL` and `title` in `hugo.toml` and `worker.name` / `worker.domains` in `cloudflare.config.ts`. Templates do not hardcode personal strings. To add your avatar, drop a source image at `assets/images/avatar.<ext>` (JPG, PNG, or WebP); if absent, the header falls back to your initials automatically.

## License

- **Code, templates, stylesheets, `DESIGN.md`, and `.agents/skills/`:** MIT License (see [`LICENSE`](LICENSE)).
- **Personal content (`data/profile.yaml`, `content/`, personal images/avatar):** All rights reserved.
