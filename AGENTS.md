## Learned User Preferences

- Never quote, cite, or reference third-party personal sites or inspiration portfolios in docs, design specs, comments, or site copy.
- Keep committed files and verification scripts portable and fork-friendly without hardcoded local user paths.
- Keep company legal names intact as provided rather than truncating suffixes such as `di ...`.
- Present the primary profile role as `Software Engineer`.
- Solo maintainer on `main`: keep branch protection on the `Verify` status check only, without required pull request reviews.

## Learned Workspace Facts

- Visual tokens and design system live in `DESIGN.md`, validated via `design.md lint DESIGN.md` and `.agents/skills/verify-design`.
- YAML syntax and the `data/profile.yaml` schema contract are validated with native `Bun.YAML` via `.agents/skills/verify-yaml`.
- Structured homepage profile data (profile, experience, projects, education) lives in `data/profile.yaml`.
- `.agents/skills/` is tracked for forkable verification tooling, while `.agents/hooks/` is local and ignored by Git.
- `hugo.toml` sets `enableGitInfo = true`, so CI checkouts need `fetch-depth: 0` for `.GitInfo` and `lastmod`.
- Static deployment targets Cloudflare Workers Static Assets via `cf` 1.0 (Node runtime, not Bun) configured in `cloudflare.config.ts`.
- CI/CD uses a single `.github/workflows/verify.yml` workflow that builds once, uploads `./public`, and runs a path-gated `Deploy to Cloudflare` job (plus `workflow_dispatch`) against the `production` GitHub environment.
- `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are scoped strictly to the `production` GitHub environment (restricted to `main`), so `pull_request` runs never access secrets.
- Self-hosted subsetted WOFF2 fonts live in `static/fonts/`, while TTF fonts in `assets/fonts/` are used only at build time for Open Graph cover PNGs via `layouts/_partials/og-image.html`.
- `scripts/generate_icons.py` generates sized icon and favicon assets from `assets/images/avatar.jpeg`, and `assets/site.webmanifest` is rendered dynamically from `data/profile.yaml`.
- `samuele.lol` security and `Cache-Control` headers are versioned in `static/_headers`, and live post-deploy checks run via `.agents/skills/verify-deploy`.
