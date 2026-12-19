# Build and emitted artifacts

## Sub-features
- Clean Hugo production build with garbage collection, minification, and stale-file cleanup.
- Required outputs: `index.html`, `404.html`, `writing/index.html`, `writing/index.xml`, `fonts/inter-latin.woff2`, `fonts/geist-mono-latin.woff2`, `sitemap.xml`, `robots.txt`, `index.xml`, `llms.txt`, `_headers`, `favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest`.
- Inlined minified CSS (`<style>` in `<head>`) and single fingerprinted `js/theme.min.*.js`.
- Build-time `1200x630` OG cover PNG (`public/og/home.png`) referenced by `og:image` and `twitter:image`.
- `_headers` security and immutable cache directives (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, `Content-Security-Policy`, `Cache-Control`).
- No `localhost:1313` or `livereload.js` leaks; `404.html` emits `noindex` and omits `canonical`.

## How to get to it (user POV)
Run `hugo --gc --minify --cleanDestinationDir` from the repository root and inspect `public/`.

## Driving it with `check_site.ts`
Run `bun .agents/skills/verify-site/scripts/check_site.ts <output.json>`. Confirm exit `0`, `"ok": true`, and `"failed": 0` (including `no-dev-server-leaks` and `404-noindex-no-canonical`).

## Gotchas
- Omitting `--cleanDestinationDir` leaves stale fingerprinted CSS/JS files in `public/` across edits.
- Running `hugo server` overwrites `public/` with `localhost:1313` and `livereload.js`; always run a clean production build before checking or deploying.
- Hugo v0.156+ removed `.Site.Data` / `site.Data`; templates must use `hugo.Data`.
