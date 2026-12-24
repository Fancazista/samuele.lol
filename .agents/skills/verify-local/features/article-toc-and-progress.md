# Article TOC and reading progress

## Sub-features

- Right-side sticky outline (`on this page`) listing Hugo's build-time `h2` and `h3` headings on viewports `>= 1160px`.
- Active-section indicator (`2px` left accent border + bold ink + `aria-current="location"`).
- Mutually exclusive reading progress: sidebar meter + `%` on wide desktop (`>= 1160px`) when headings exist; top `2px` bar on narrow viewports (`< 1160px`) or heading-less posts.
- No `"X min left"` or `"X% left"` readout in the TOC rail.

## How to get to it (user POV)

Open any published article with `h2`/`h3` headings, such as `http://127.0.0.1:4173/writing/pstack-antigravity/`.

## Driving it with browser tooling

1. At `1440x900`:
   - Confirm `.article-toc` is visible and positioned right of `.article` with no overlap.
   - Confirm `.reading-progress` is hidden (`display: none`).
   - Confirm `[data-toc-status]` reads `"0%"` at the top, updates near `"50%"` mid-scroll, and reaches `"100%"` at the bottom.
   - Click a link in `.toc-nav #TableOfContents` and confirm the matching heading scrolls near `y: 24` and receives focus (`tabindex="-1"`).
2. At `768x1024` and `390x844`:
   - Confirm `.article-toc` is hidden.
   - Confirm `.reading-progress` is visible (`height: 2px`, `y: 0`).

## Gotchas

- `body:has(.article-layout.has-toc)` controls hiding `.reading-progress` at `>= 1160px`. If a post has zero `h2`/`h3` headings, `.has-toc` is omitted and the top bar stays visible on desktop.
- CSS `animation-timeline: scroll(root block)` owns the bar width when supported and `prefers-reduced-motion: no-preference`. Do not expect inline `style.transform` on the fill element in Chromium.
