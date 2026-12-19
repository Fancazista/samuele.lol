# Archive and empty state

## Sub-features
- `/writing/` branch bundle backed by `content/writing/_index.md`
- `← back` link pointing to `/`
- Chronological `120px 1fr` timeline grid (`YYYY-MM` date + title + optional summary) when posts exist
- Minimal empty-state notice (`No posts published yet.`) when zero published posts exist

## How to get to it (user POV)
Visit `/writing/` directly, or click `writing` / `all posts →` on the homepage when at least one post is published.

## Driving it with `check_writing.ts` and browser
- Static (empty state): `bun .agents/skills/verify-writing/scripts/check_writing.ts` checks `exists:writing/index.html`, `archive:back-link`, and `empty:archive-shows-empty-state`.
- Static (fixture post): add `--with-fixture` to assert `post:archive-lists-entry`.
- Browser: open `/writing/` at `1280x800` and `375x812`, confirm zero console errors and `scrollWidth <= innerWidth`.

## Gotchas
- `content/writing/` uses `_index.md` (branch bundle). Using `index.md` would suppress child posts.
- `content/writing/` is intentionally kept empty until the first real post is published; use `--with-fixture` to verify populated rendering without committing demo content.
