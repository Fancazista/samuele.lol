# Build and emitted artifacts

## Sub-features
- Clean Hugo production build with garbage collection, minification, and stale-file cleanup.
- Required root outputs: `index.html`, `404.html`, `sitemap.xml`, `robots.txt`, `index.xml`, `llms.txt`, `_headers`.
- Single fingerprinted `css/main.min.*.css` and `js/theme.min.*.js`.

## How to get to it (user POV)
Run `hugo --gc --minify --cleanDestinationDir` from the repository root and inspect `public/`.

## Driving it with `check_site.ts`
Run `bun .agents/skills/verify-site/scripts/check_site.ts <output.json>`. Confirm exit `0`, `"ok": true`, and `"failed": 0`.

## Gotchas
- Omitting `--cleanDestinationDir` leaves stale fingerprinted CSS/JS files in `public/` across edits.
- Hugo v0.156+ removed `.Site.Data` / `site.Data`; templates must use `hugo.Data`.
