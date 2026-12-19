# Live endpoints and security headers

## Sub-features
- HTTP `200` and non-empty response on `/`, `/writing/`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`, `/index.xml`, `/writing/index.xml`, and each published article + `index.md` sibling (starting with `# `)
- Security headers on `/`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy: same-origin`, and `Content-Security-Policy` with `require-trusted-types-for 'script'`
- `Cache-Control` headers from `static/_headers`:
  - `/css/*`, `/js/*`, `/fonts/*`, `/images/*`: `public, max-age=31536000, immutable`
  - `/og/*`, `/favicon.ico`, `/favicon-32x32.png`, `/apple-touch-icon.png`, `/icon-192.png`, `/icon-512.png`, `/site.webmanifest`: `public, max-age=86400, stale-while-revalidate=604800`
  - HTML/feeds/crawler outputs stay at default `public, max-age=0, must-revalidate`
- Unknown route returns HTTP `404` with `<meta name="robots" content="noindex">`

## How to get to it (user POV)
Request the live URLs on `https://samuele.lol/` (or set `DEPLOY_URL` to a Cloudflare Workers preview URL).

## Driving it with `check_deploy.ts`
Run `bun .agents/skills/verify-deploy/scripts/check_deploy.ts [output.json]`. Confirm all `http:*`, `headers:security`, and `headers:cache:*` checks report `"ok": true`.

## Gotchas
- Cloudflare Workers Static Assets propagation can take a few seconds after deployment; `.github/workflows/verify.yml` retries `check_deploy.ts` up to 3 times (5s delay) automatically. Re-run once manually if running locally right after a deploy.
- For Workers Static Assets, `static/_headers` in the deployed Worker (not zone Cache Rules `browser_ttl`) controls live `Cache-Control` headers; redeploy after editing `static/_headers`.
