---
name: verify-deploy
description: Verify the live deployed samuele.lol site over HTTPS — HTTP statuses, security/cache headers, 1200x630 Open Graph cover PNGs, summary_large_image cards, @graph JSON-LD (zero deprecated HowTo/FAQPage), RSS, llms.txt, Markdown sibling output, and 404 noindex. Use after pushing to main or deploying to Cloudflare Workers Static Assets.
---

# Verify deploy

Verifies the live production deployment of `samuele.lol` (default `https://samuele.lol`, override via `DEPLOY_URL`) using Bun's native `fetch` (zero npm dependencies, fork-friendly).

## Launch

No local server required. Checks run directly against the deployed HTTPS origin from the repository root using Bun (`1.4.4+`).

For GitHub Actions deploys, keep verification and deployment in one workflow (`.github/workflows/verify.yml`): compute `should_deploy` via `git diff --name-only "$BEFORE" "$AFTER"` (falling back to `true` if `git cat-file -e "$BEFORE^{commit}"` fails on force-push), upload `./public` only when deploying, and gate the `deploy` job on `if: needs.verify.outputs.should_deploy == 'true'` rather than duplicating build/verify steps in a second workflow.

## Doctor

Read-only check confirming Bun, network reachability, and live origin response:

```sh
bun --version && curl -sI -o /dev/null -w "%{http_code}\n" https://samuele.lol/
```

PowerShell:
```powershell
bun --version; (Invoke-WebRequest -Uri "https://samuele.lol/" -Method Head -UseBasicParsing).StatusCode
```

Ready state: Bun version printed and HTTP `200` returned for `/`.

## Drive

Run the live post-deploy validator against production (or pass a custom preview URL via `DEPLOY_URL`):

```sh
bun .agents/skills/verify-deploy/scripts/check_deploy.ts /tmp/verify-deploy-evidence.json
```

PowerShell:
```powershell
bun .agents/skills/verify-deploy/scripts/check_deploy.ts "$env:TEMP\verify-deploy-evidence.json"
```

Pass condition: exit `0`, `"ok": true`, `"failed": 0`.

## Evidence

Save proof artifacts outside the repository working tree so they survive cleanup and stay untracked:
- macOS/Linux: `/tmp/verify-deploy-evidence.json`
- Windows PowerShell: `$env:TEMP\verify-deploy-evidence.json`

Proof standard: run against the real deployed origin after Cloudflare Workers finishes publishing. Verify the evidence file exists after the run.

## Cleanup

No background processes, ports, or scratch files are created. Do not delete the evidence file.

## Helpers

- [check_deploy.ts](scripts/check_deploy.ts): fetches live routes (`/`, `/writing/`, `/writing/<slug>/`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`, `/index.xml`, `/writing/index.xml`, `/writing/<slug>/index.md`, and a missing route for `404`), asserts HTTP status codes, security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, `Content-Security-Policy` with `require-trusted-types-for 'script'`), `Cache-Control` headers (`/fonts/inter-latin.woff2`, resolved `/images/*.webp` avatar, `/og/home.png`, `/favicon.ico`, `/site.webmanifest`), `1200x630` PNG magic/dimensions for every resolved `og:image`, `twitter:card="summary_large_image"`, `article:tag`, and `@graph` JSON-LD (`ProfilePage`, `Person`, `WebSite`, `SoftwareSourceCode`, `CollectionPage`, `ItemList`, `TechArticle`, `BreadcrumbList`, zero deprecated `HowTo`/`FAQPage`).
  - Usage: `bun .agents/skills/verify-deploy/scripts/check_deploy.ts [output.json]`
  - Self-test (page-bundle + flat slug discovery): `bun .agents/skills/verify-deploy/scripts/check_deploy.ts --self-test`
  - Optional env var: `DEPLOY_URL` (defaults to `https://samuele.lol`).
  - Note: always compute inline `<script>` CSP `sha256-` hashes from built `public/index.html` after `hugo --gc --minify`, never from source templates.
