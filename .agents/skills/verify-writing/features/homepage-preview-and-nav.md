# Homepage preview and nav gating

## Sub-features
- Identity nav shows `writing` link (`/writing/`) only when published posts exist
- `#writing` preview section displays the latest 5 posts in the `120px 1fr` timeline grid with inline `all posts →` link
- Both nav link and preview section stay hidden when zero published posts exist

## How to get to it (user POV)
Open `/` and inspect the header nav and the bottom section before the footer.

## Driving it with `check_writing.ts`
- Empty state: `bun .agents/skills/verify-writing/scripts/check_writing.ts` asserts `empty:home-hides-writing-nav` and `empty:home-hides-writing-section`.
- Populated state: `bun .agents/skills/verify-writing/scripts/check_writing.ts --with-fixture` asserts `post:home-nav-link` and `post:home-all-posts-link`.

## Gotchas
- Hugo minifies attribute quotes on simple values (`href=/writing/` instead of `href="/writing/"`); assertions must match minified HTML.
