## Learned User Preferences

- Never quote, cite, or reference third-party personal sites or inspiration portfolios in docs, design specs, comments, or site copy.
- Keep committed files and verification scripts portable and fork-friendly without hardcoded local user paths.
- Keep company legal names intact as provided rather than truncating suffixes such as `di ...`.
- Present the primary profile role as `Software Engineer`.
- Keep the repository private until explicitly asked to make it public.

## Learned Workspace Facts

- Visual tokens and design system live in `DESIGN.md`, validated via `design.md lint DESIGN.md` and `.agents/skills/verify-design`.
- YAML syntax and the `data/profile.yaml` schema contract are validated with native `Bun.YAML` via `.agents/skills/verify-yaml`.
- Structured homepage profile data (profile, experience, projects, education) lives in `data/profile.yaml`.
- `.agents/skills/` is tracked for forkable verification tooling, while `.agents/hooks/` is local and ignored by Git.
- `hugo.toml` sets `enableGitInfo = true`, so CI checkouts need `fetch-depth: 0` for `.GitInfo` and `lastmod`.
- Static deployment targets Cloudflare Workers Static Assets via `cf` 1.0 (Node runtime, not Bun) configured in `cloudflare.config.ts`.
