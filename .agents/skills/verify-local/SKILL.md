---
name: verify-local
description: Launch, doctor-check, and interactively verify samuele.lol locally across desktop (1440x900), tablet (768x1024), and mobile (390x844) — covering the Hugo dev/static build, right-side TOC, single reading progress indicator, edge-to-edge native dialog lightbox, dual-theme contrast, and CSP/Trusted-Types safety. Use when testing UI or article changes locally before opening or merging a PR.
---

# Verify local

Runs and verifies `samuele.lol` locally the way a reader uses it across desktop, tablet, and mobile viewports.

## Launch

1. Build the production static output from the repository root:
   ```sh
   hugo --gc --minify --cleanDestinationDir
   ```
2. Serve `public/` on loopback (do not bind `0.0.0.0`):
   ```sh
   python -m http.server 4173 --bind 127.0.0.1 --directory public
   ```
   (Use `python3` on macOS/Linux if `python` is unavailable. Ready state: HTTP `200` on `http://127.0.0.1:4173/` and `http://127.0.0.1:4173/writing/`.)
3. For live authoring with drafts and instant reload (never used for final proof checks):
   ```sh
   hugo server -D --disableFastRender
   ```

Two runs can run side by side by passing different `--bind`/`port` values (for example `4174`).

## Doctor

One read-only check confirming toolchain, built artifacts, single-JS homepage guarantee, and zero `innerHTML` usage (Trusted Types CSP compliance):

```sh
bun .agents/skills/verify-local/scripts/doctor.ts
```

Optional: pass a port to check if it is free (`bun .agents/skills/verify-local/scripts/doctor.ts 4173`). Pass condition: exit `0` and `"ok": true`.

## Drive

1. Run the existing automated gates in one pass:
   ```sh
   bun run lint:design && bun run verify:design && bun run verify:yaml && bun run verify:site && bun run verify:writing
   ```
   (On Windows PowerShell 5.1, replace `&&` with `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE };`.)
2. Run the browser verification matrix against `http://127.0.0.1:4173/writing/pstack-antigravity/` (or any published post with `h2`/`h3` headings and a bundle image):
   - **Desktop (`1440x900`)**: follow [features/article-toc-and-progress.md](features/article-toc-and-progress.md) and [features/lightbox-desktop-and-mobile.md](features/lightbox-desktop-and-mobile.md).
   - **Tablet (`768x1024`)**: verify top progress bar visible, TOC hidden, edge-to-edge lightbox image with overlaid top-right `close` and bottom caption.
   - **Mobile (`390x844`)**: verify zero horizontal overflow, top progress bar visible, TOC hidden, `100%` edge-to-edge lightbox image (`x: 0`), tap outside closes.
   - **Themes**: toggle `button[data-theme-value="light"]`, `button[data-theme-value="dark"]`, and `button[data-theme-value="system"]` per [features/theme-and-responsive.md](features/theme-and-responsive.md).

Prefer stable selectors (`[data-toc-status]`, `[data-reading-progress]`, `[data-zoomable]`, `[data-lightbox-close]`, `[data-lightbox-zoom-in]`, `[data-lightbox-zoom-out]`, `[data-lightbox-zoom-reset]`, `button[data-theme-value]`) over coordinates or visual text.

## Evidence

Write JSON proof reports outside the repo so they survive cleanup and stay untracked:
- macOS/Linux: `/tmp/verify-local-doctor.json`
- Windows PowerShell: `$env:TEMP\verify-local-doctor.json`

Proof standard:
- Capture exact `boundingBox()` values for desktop/tablet/mobile lightbox and progress visibility.
- Record zero console errors on every route tested.
- Exercise real click, scroll, and keyboard (`Escape`, `+`, `-`, `0`) paths.

## Cleanup

Stop only the HTTP server process or background task you started. Never kill by process name (`python`). Leave evidence files in `$env:TEMP` / `/tmp`.

## Helpers

- [doctor.ts](scripts/doctor.ts): read-only check verifying Hugo, Bun, Python, `public/` build freshness, homepage single-JS rule (`theme.js` only), article `article.js` presence, `static/_headers` CSP integrity, and zero `innerHTML` / `outerHTML` / `document.write` calls in `assets/js/`.
  - Usage: `bun .agents/skills/verify-local/scripts/doctor.ts [output.json]`
