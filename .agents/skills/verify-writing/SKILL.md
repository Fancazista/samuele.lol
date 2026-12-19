---
name: verify-writing
description: Verify the Hugo writing/blog system for samuele.lol — empty-state archive, published article rendering, build-time Chroma dual-theme syntax classes, TechArticle JSON-LD, Open Graph article tags, Markdown sibling output, RSS feeds, llms.txt, and homepage preview gating. Use after changing writing templates, Chroma CSS, Hugo output formats, or adding posts under content/writing/.
---

# Verify writing

Verifies the blog and technical writing subsystem of this Hugo repository (`content/writing/`, `layouts/section.html`, `layouts/page.html`, `layouts/page.md`, `layouts/_markup/render-image.html`, `layouts/_partials/jsonld.html`, `layouts/_partials/head.html`, `layouts/home.llms.txt`, and Chroma styles in `assets/css/main.css`).

All checks are fork-friendly and keep `content/writing/` clean when no real posts exist.

## Launch

1. From the repository root, build a clean production site when checking the current repo state:
   ```sh
   hugo --gc --minify --cleanDestinationDir
   ```
2. For full publishing-pipeline verification while `content/writing/` is empty, run the helper with `--with-fixture`. It creates a unique temporary post under `content/writing/`, builds into an isolated temp directory (`--destination <tmp>`), runs all assertions against that build, and deletes both the fixture post and temp output directory in `finally` (never touches `public/` or leaves drafts in Git).
3. For browser checks against an active post, serve the isolated build directory (or `public/` when real posts exist) on a loopback port:
   ```sh
   python -m http.server 4173 --directory public --bind 127.0.0.1
   ```
   (Use `python3` on macOS/Linux if `python` is absent. Ready state: HTTP `200` on `http://127.0.0.1:4173/writing/`.)

Two runs can run side by side by using different ports and unique temp output directories.

## Doctor

Read-only check confirming Hugo, Bun, the archive bundle, and writing templates exist:

```sh
hugo version && bun --version && test -f content/writing/_index.md && test -f layouts/section.html && test -f layouts/page.html && test -f layouts/page.md
```

PowerShell:
```powershell
hugo version; bun --version; Test-Path content/writing/_index.md; Test-Path layouts/section.html; Test-Path layouts/page.html; Test-Path layouts/page.md
```

Ready state: Hugo v0.158+ printed, Bun printed, all four files return `true`. If `hugo` is not on `PATH` on Windows, pass its full path via `HUGO_BIN`.

## Drive

1. **Current repo state check (works for both empty-state and populated `content/writing/`):**
   ```sh
   bun .agents/skills/verify-writing/scripts/check_writing.ts /tmp/verify-writing-evidence.json
   ```
   PowerShell:
   ```powershell
   bun .agents/skills/verify-writing/scripts/check_writing.ts "$env:TEMP\verify-writing-evidence.json"
   ```
   Pass condition: exit `0`, `"ok": true`, `"failed": 0`.

2. **Full fixture round-trip (proves article, Chroma, JSON-LD, `.md`, RSS, `llms.txt`, and homepage preview even when `content/writing/` is empty):**
   ```sh
   bun .agents/skills/verify-writing/scripts/check_writing.ts --with-fixture /tmp/verify-writing-fixture-evidence.json
   ```
   PowerShell:
   ```powershell
   bun .agents/skills/verify-writing/scripts/check_writing.ts --with-fixture "$env:TEMP\verify-writing-fixture-evidence.json"
   ```
   Pass condition: exit `0`, `"ok": true`, `"failed": 0`, and `content/writing/` contains no leftover fixture file afterward.

3. **Live browser checks (when verifying CSS/layout/contrast changes):**
   - Check `/writing/` at `1280x800` and `375x812`: `← back` link, `writing` `h1`, zero console errors, zero horizontal overflow.
   - Check an article page (`/writing/<slug>/`) at `1280x800` and `375x812`:
     - Toggle `button[data-theme-value="dark"]` → canvas `rgb(0, 0, 0)`, code surface `rgb(26, 26, 26)`, `.chroma .s` readable (`rgb(134, 239, 172)`).
     - Toggle `button[data-theme-value="light"]` → canvas `rgb(255, 255, 255)`, code surface `rgb(245, 245, 245)`, `.chroma .s` readable (`rgb(22, 101, 52)`).
     - Confirm page `scrollWidth <= innerWidth` while wide `<pre>` blocks scroll horizontally inside `pre` (`overflow-x: auto`).

## Evidence

Save JSON evidence outside the repository so it survives cleanup and stays untracked:
- macOS/Linux: `/tmp/verify-writing-evidence.json` (and `/tmp/verify-writing-fixture-evidence.json`)
- Windows PowerShell: `$env:TEMP\verify-writing-evidence.json` (and `$env:TEMP\verify-writing-fixture-evidence.json`)

Proof standard: run against real Hugo output (`--gc --minify --cleanDestinationDir`). Verify the evidence file still exists after cleanup.

## Cleanup

- `check_writing.ts --with-fixture` removes its temporary fixture Markdown file and temp Hugo destination directory automatically inside `finally`.
- If you started a local HTTP server for browser checks, stop only the server PID/task you started. Never kill by process name (`python`). Never delete evidence files.

## Helpers

- [check_writing.ts](scripts/check_writing.ts): verifies empty-state or populated writing build artifacts, archive `og-cover` + `@graph` JSON-LD (`CollectionPage`, `ItemList`, `BreadcrumbList`), article `TechArticle` JSON-LD (`ImageObject`, `wordCount`, `timeRequired`, `BreadcrumbList`, optional `about` `SoftwareSourceCode`), `1200x630` OG cover + `summary_large_image` tags, Open Graph `article` + `article:tag` meta tags, alternate `text/markdown` link, Chroma `.chroma` classes, `index.md` sibling output, RSS feeds, `llms.txt` `## Writing` section, and homepage nav/preview gating.
  - Usage: `bun .agents/skills/verify-writing/scripts/check_writing.ts [--with-fixture] [output.json]`
  - Optional env var: `HUGO_BIN` (defaults to `hugo` on `PATH`).
