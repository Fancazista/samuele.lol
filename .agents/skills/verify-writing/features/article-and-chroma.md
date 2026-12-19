# Article view and Chroma highlighting

## Sub-features
- Distraction-free reading view (`layouts/page.html`) with `← back` link to `/writing/`
- `24px Inter 600` article title and single `Geist Mono` metadata line (`YYYY-MM-DD · N min read`)
- Prose constrained to `<= 65ch` with underlined links, blockquotes, horizontally scrollable tables (`layouts/_markup/render-table.html` / `.table-wrap`), and captioned images (`layouts/_markup/render-image.html`)
- Build-time Hugo Chroma highlighting (`noClasses = false`) with dual-theme CSS variables in `assets/css/main.css`

## How to get to it (user POV)
Click any post title from `/` or `/writing/`, or open `/writing/<slug>/`.

## Driving it with `check_writing.ts` and browser
- Static: `bun .agents/skills/verify-writing/scripts/check_writing.ts` (or with `--with-fixture`) verifies `post:article-html-exists`, `post:article-back-link`, `post:chroma-classes`, `post:og-cover`, and `post:article-tag-meta`.
- Browser: toggle `button[data-theme-value="dark"]` and `button[data-theme-value="light"]`; verify canvas (`#000000` / `#ffffff`), code surface (`#1a1a1a` / `#f5f5f5`), and `.chroma` token colors remain readable, and `<pre>` and `.table-wrap` scroll horizontally on `375x812` without page overflow.

## Gotchas
- Zero client-side highlighting JS is allowed; if code blocks lose color, check `noClasses = false` in `hugo.toml` and `.chroma` rules in `assets/css/main.css`.
- In light mode, `#dc2626` falls slightly below `4.5:1` on `#f5f5f5`, so Chroma error tokens use `#b91c1c`.
