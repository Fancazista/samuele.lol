# samuele.lol

Minimal dual-theme personal portfolio and technical writing site built with Hugo, semantic HTML5, and vanilla CSS/JS.

This repository hosts the live source and content for [samuele.lol](https://samuele.lol). You can fork it, swap in your own profile data and writing, and publish your own site with the same layout, design system, and tooling.

## Features

- Data-driven homepage read from [`data/profile.yaml`](data/profile.yaml) (no personal strings hardcoded in templates)
- Light, dark, and system themes via CSS custom properties and a tiny pre-paint script (no FOUC)
- Self-hosted variable WOFF2 fonts (`Inter` and `Geist Mono`)
- Build-time syntax highlighting via Hugo Chroma (dual-theme, zero client-side JS)
- Article reading controls with a build-time right-side table of contents (`h2` and `h3`), a single active reading progress indicator (sidebar meter on wide screens, top `2px` bar otherwise), and an edge-to-edge zoomable native `<dialog closedby="any">` image lightbox with overlaid controls and caption
- Build-time `1200x630` Open Graph cover PNG generation from your profile, site host, and article title
- Machine-readable outputs: `@graph` JSON-LD (`ProfilePage`, `Person`, `WebSite`, `SoftwareSourceCode`, `CollectionPage`, `ItemList`, `TechArticle`, `BreadcrumbList`), RSS feeds, `sitemap.xml`, `robots.txt`, `/llms.txt`, and Markdown sibling pages (`/writing/<slug>/index.md`)
- Responsive avatar WebP variants and PNG icons generated at build time, with automatic initials fallback when no avatar exists

## Prerequisites

- **Hugo Extended** v0.158+ (verified on v0.172.3; uses `layouts/_partials/`, `locale`, and `hugo.Data`)
- **Bun** 1.4.4+ (installs devDependencies and runs verification scripts)
- **Node.js** 22+ / LTS (required to run Cloudflare CLI `cf` 1.0; Bun is not supported by `cf`)
- **Python** 3.10+ (stdlib only for design contrast checks; install `Pillow` only if regenerating `static/favicon.ico`)

Install devDependencies once after cloning:

```sh
bun install
```

## Development & Build

```sh
# Local dev server (includes drafts)
hugo server -D --disableFastRender

# Production build (outputs to public/)
hugo --gc --minify --cleanDestinationDir
```

Build outputs include:
- `public/index.html` and `public/404.html`
- `public/writing/index.html` and `public/writing/index.xml`
- `public/writing/<slug>/index.html` and `public/writing/<slug>/index.md`
- `public/og/*.png` (`1200x630` generated Open Graph covers)
- `public/sitemap.xml`, `public/robots.txt`, and `public/index.xml`
- `public/llms.txt` (generated from `hugo.Data.profile` and published writing)

## Make It Yours (Forking)

Fork the repository, clone it, and replace the personal data with your own:

1. **Profile & copy:** edit [`data/profile.yaml`](data/profile.yaml) with your `name`, `role`, `location`, `about`, `email`, `links` (`github`, `x`, `email`), `experience`, `projects`, and `education`.
2. **Site URL & title:** update `baseURL` and `title` in [`hugo.toml`](hugo.toml). Open Graph covers and `site.webmanifest` derive the host from `baseURL` automatically.
3. **Avatar & icons:** replace `assets/images/avatar.jpeg` with your image (`jpg`, `jpeg`, `png`, or `webp`), or delete it to fall back to your initials. If you use an avatar image, regenerate `static/favicon.ico`:
   ```sh
   bun run generate:icons
   ```
   (Requires Python `Pillow`: `pip install pillow`.)
4. **Writing:** remove or replace existing posts under `content/writing/` (see [License & Attribution](#license--attribution)).
5. **Deploy config:** update `worker.name` and `worker.domains` in [`cloudflare.config.ts`](cloudflare.config.ts), or delete it if hosting elsewhere.
6. **Optional styling:** adjust tokens in [`DESIGN.md`](DESIGN.md) and [`assets/css/main.css`](assets/css/main.css), and update `background_color` / `theme_color` in [`assets/site.webmanifest`](assets/site.webmanifest) if changing colors.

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

Optional frontmatter fields supported by templates:
- `lastmod`: updated ISO date for `article:modified_time` and `dateModified`
- `image`: explicit Open Graph cover path or URL (or place `cover.*` inside a page bundle)
- `repo`, `repoName`, `license`, `programmingLanguage`: emits a `SoftwareSourceCode` node on the article's `TechArticle` JSON-LD

Notes:
- Never commit sensitive `draft: true` files to a public repository; drafts remain visible in Git history.
- Fenced code blocks use Hugo's build-time Chroma highlighter (`noClasses = false`) styled for both light and dark modes in `assets/css/main.css`.
- When zero published posts exist, the homepage hides the `writing` nav link and preview section, and `/writing/` shows a minimal empty state.

## Scripts & Verification

Run from the repository root (`.github/workflows/verify.yml` runs these on `main` pushes and PRs):

| Command | Purpose |
| --- | --- |
| `bun run lint:design` | Lint [`DESIGN.md`](DESIGN.md) with pinned `@google/design.md` |
| `bun run verify:design` | Check dual-theme WCAG contrast and token integrity |
| `bun run verify:yaml` | Validate `data/*.yaml` and `content/**/*.md` frontmatter |
| `bun run verify:site` | Verify built `public/` artifacts, avatar, theme switcher, and JSON-LD |
| `bun run verify:writing` | End-to-end writing check with a temporary fixture article |
| `bun run generate:icons` | Regenerate `static/favicon.ico` from `assets/images/avatar.*` |

After deploying, verify the live site with:

```sh
DEPLOY_URL=https://your-domain.example bun .agents/skills/verify-deploy/scripts/check_deploy.ts
```

(On macOS/Linux, substitute `python3` if `python` is unavailable when calling Python scripts directly.)

## Deployment (Cloudflare Workers Static Assets)

This site deploys automatically to **Cloudflare Workers + Workers Static Assets** via Cloudflare CLI (`cf` 1.0, pinned in `devDependencies`) from the single [`.github/workflows/verify.yml`](.github/workflows/verify.yml) workflow, though any static host that serves `public/` works:

- **Config:** [`cloudflare.config.ts`](cloudflare.config.ts) (assets-only Worker, `htmlHandling: "auto-trailing-slash"`, `notFoundHandling: "404-page"`, custom domain `samuele.lol`).
- **Headers:** [`static/_headers`](static/_headers) is copied to `public/_headers` with security headers and immutable caching for `/css/*`, `/js/*`, and `/fonts/*`.
- **CI/CD workflow:** [`.github/workflows/verify.yml`](.github/workflows/verify.yml) checks out full history (`fetch-depth: 0` for `enableGitInfo = true`), builds and verifies on every push/PR to `main`, uploads `./public` only when site files change (or on manual `workflow_dispatch`), deploys via `node ./node_modules/cf/bin/cf deploy ./public`, and runs `check_deploy.ts` against the live URL.
- **GitHub environment & secrets:** create a `production` environment in **Settings > Environments** with:
  - `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID
  - `CLOUDFLARE_API_TOKEN`: scoped token with Account `Workers Scripts: Edit` and Zone `Workers Routes: Edit`, `DNS: Edit`, `Zone: Read` for your domain only
- **Deploy URL for forks:** update `environment.url` and `DEPLOY_URL` in [`.github/workflows/verify.yml`](.github/workflows/verify.yml) to match your domain.
- **Local dry-run:** after running `bun install` and `hugo --gc --minify --cleanDestinationDir`, run:
  ```sh
  node ./node_modules/cf/bin/cf deploy ./public --dry-run
  ```
  (`cf` requires Node.js LTS, not Bun, to load `cloudflare.config.ts`.)

## Repository Layout

```text
.
├── assets/          # CSS, theme JS, fonts (TTF for OG images), avatar, webmanifest
├── content/writing/ # Markdown articles and section index
├── data/            # Structured homepage data (profile.yaml)
├── layouts/         # Custom Hugo templates, partials, OG generator, JSON-LD, llms.txt
├── scripts/         # generate_icons.py (multi-size favicon.ico CLI)
├── static/          # _headers, favicon.ico, self-hosted WOFF2 fonts
├── .agents/skills/  # Portable verification scripts and skill docs
├── .github/         # Single CI verify & path-gated deploy workflow
├── DESIGN.md        # Design system tokens and rules
├── cloudflare.config.ts
└── hugo.toml
```

## License & Attribution

- **Code, templates, stylesheets, `DESIGN.md`, and `.agents/skills/`:** MIT License (see [`LICENSE`](LICENSE)).
- **Written content (`content/`):** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (see [`content/LICENSE`](content/LICENSE)). You may quote, cite, share, and adapt articles with credit and a link back to [samuele.lol](https://samuele.lol).
- **Personal profile data and images (`data/profile.yaml`, `assets/images/avatar.*`):** Copyright (c) 2026 Samuele Lucariello. You may display them to link to or describe the author or this site. Do not use them to impersonate the author or imply endorsement. Replace them with your own data in a fork.

If you build your own portfolio from this repository, keep the MIT license notice and please include a credit link back to [samuele.lol](https://samuele.lol) or this repository so people know the design and code originate here.
