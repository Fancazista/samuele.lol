---
name: verify-site
description: Verify the built Hugo static site in public/ — emitted artifacts, WebP avatar, dual-theme switcher, Person JSON-LD, data/profile.yaml parity, and responsive browser checks. Use after building samuele.lol or changing templates, styles, scripts, or profile data.
---

# Verify site

Verifies the built static output of this Hugo repository (`public/`) from a clean production build using Bun and a browser/HTTP harness. All checks are fork-friendly and read expectations dynamically from `data/profile.yaml`.

## Launch

1. Build a clean production site from the repository root:
   ```sh
   hugo --gc --minify --cleanDestinationDir
   ```
2. For browser checks, serve `public/` on an isolated loopback port (no auth, no external dependencies):
   ```sh
   python -m http.server 4173 --directory public --bind 127.0.0.1
   ```
   (Use `python3` on macOS/Linux if `python` is absent. Ready state: process listening on `http://127.0.0.1:4173/` returning HTTP `200` for `/`.)

Two runs can run side by side by choosing different ports (e.g., `4173`, `4174`).

## Doctor

Read-only check confirming Hugo, Bun, `data/profile.yaml`, and built `public/` exist:

```sh
hugo version && bun --version && test -f data/profile.yaml && test -f public/index.html
```

PowerShell:
```powershell
hugo version; bun --version; Test-Path data/profile.yaml; Test-Path public/index.html
```

Ready state: Hugo v0.158+ printed, Bun printed, `data/profile.yaml` and `public/index.html` exist.

## Drive

1. **Static artifact, JSON-LD, avatar, and profile parity check (no server needed):**
   ```sh
   bun .agents/skills/verify-site/scripts/check_site.ts /tmp/verify-site-evidence.json
   ```
   PowerShell:
   ```powershell
   bun .agents/skills/verify-site/scripts/check_site.ts "$env:TEMP\verify-site-evidence.json"
   ```
   Pass condition: exit `0`, `"ok": true`, `"failed": 0`.

2. **Live browser checks against `http://127.0.0.1:4173/`:**
   - Open `/` and confirm `0` console errors and `0` failing requests (`200` for HTML, CSS, JS, and avatar WebP if present).
   - Check overflow (`document.documentElement.scrollWidth <= window.innerWidth`) at `1280x800` and `375x812`.
   - Exercise footer buttons (`button[aria-label="Dark"]`, `button[aria-label="Light"]`, `button[aria-label="System"]`), verifying `<html class="dark">`, `data-theme-preference`, `aria-pressed`, `localStorage.getItem('theme')`, and persistence across reload.
   - Confirm `prefers-reduced-motion: reduce` disables `.cursor` animation and `body` transition duration.
   - Open `/404.html` and confirm `404` and `← back` render with `0` console errors.

## Evidence

Save proof artifacts outside the repository working tree so they survive cleanup and stay untracked:
- macOS/Linux: `/tmp/verify-site-evidence.json`
- Windows PowerShell: `$env:TEMP\verify-site-evidence.json`

Proof standard: run against the real `public/` output produced by `hugo --gc --minify --cleanDestinationDir`. Verify the evidence file exists after teardown.

## Cleanup

Stop only the HTTP server process you started (by PID/task ID, never by killing all `python` processes). Remove no evidence files.

## Helpers

- [check_site.ts](scripts/check_site.ts): verifies required files in `public/` (including `writing/index.html`, `writing/index.xml`, self-hosted `fonts/*.woff2`, `favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest`), exactly one fingerprinted CSS and JS asset, homepage `@graph` JSON-LD (`ProfilePage`, `Person` with `512px` WebP `image`, `WebSite`, `SoftwareSourceCode`, zero deprecated `HowTo`/`FAQPage`), `1200x630` OG cover image + `summary_large_image` tags (`og-cover-home`), `data/profile.yaml` content parity (name, role, companies, projects, stats), avatar WebP `srcset` (`1x`/`2x`/`3x`) and attributes (`width`, `height`, `alt`) or initials fallback, `_headers` security/cache directives, `no-dev-server-leaks` (`localhost:1313` / `livereload.js`), and `404-noindex-no-canonical`. Invoke as `bun .agents/skills/verify-site/scripts/check_site.ts [output.json]`.
