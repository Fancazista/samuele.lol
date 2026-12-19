# Archive and empty state

## Sub-features
- `/writing/` branch bundle backed by `content/writing/_index.md`
- `← back` link pointing to `/`
- Chronological `120px 1fr` timeline grid (`YYYY-MM` date + title + optional summary) when posts exist
- Minimal empty-state notice (`No posts published yet.`) when zero published posts exist

## How to get to it (user POV)
Visit `/writing/` directly, or click `writing` / `all posts →` on the homepage when at least one post is published.

## Driving it with `check_writing.ts` and browser
- Static (current repo state): `bun .agents/skills/verify-writing/scripts/check_writing.ts` checks `exists:writing/index.html`, `archive:back-link`, `archive:og-cover`, `archive:jsonld-collection`, and automatically runs `empty:archive-shows-empty-state` (when 0 published posts) or `post:archive-lists-entry` (when posts exist, e.g. `colab-run-llm.md`).
- Static (fixture round-trip): add `--with-fixture` to test an isolated temporary post regardless of repo state.
- Browser: open `/writing/` at `1280x800` and `375x812`, confirm zero console errors and `scrollWidth <= innerWidth`.

## Gotchas
- `content/writing/` uses `_index.md` (branch bundle). Using `index.md` would suppress child posts.
- Use `--with-fixture` whenever testing a fresh post round-trip without modifying real articles in `content/writing/`.
