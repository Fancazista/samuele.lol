# Live endpoints and security headers

## Sub-features
- HTTP `200` and non-empty response on `/`, `/writing/`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`, `/index.xml`, `/writing/index.xml`, and each published article + `index.md` sibling
- Security headers on `/`: `X-Content-Type-Options: nosniff`, `Referrer-Policy` (`strict-origin-when-cross-origin`), `X-Frame-Options: DENY`
- Unknown route returns HTTP `404` with `<meta name="robots" content="noindex">`

## How to get to it (user POV)
Request the live URLs on `https://samuele.lol/` (or set `DEPLOY_URL` to a Cloudflare Workers preview URL).

## Driving it with `check_deploy.ts`
Run `bun .agents/skills/verify-deploy/scripts/check_deploy.ts [output.json]`. Confirm all `http:*` and `headers:security` checks report `"ok": true`.

## Gotchas
- Cloudflare Workers Static Assets propagation can take a few seconds after deployment; re-run once propagation completes if a fresh check sees stale output.
