# Live Open Graph cover images

## Sub-features
- `twitter:card` set to `summary_large_image` on `/`, `/writing/`, and published articles
- Resolved `og:image` URL returns HTTP `200` with non-empty PNG bytes and exact IHDR dimensions `1200x630`
- `<meta property="article:tag">` present on published articles

## How to get to it (user POV)
Inspect `<head>` on `https://samuele.lol/`, `/writing/`, and `/writing/<slug>/`, and fetch the referenced `og:image` URL.

## Driving it with `check_deploy.ts`
Run `bun .agents/skills/verify-deploy/scripts/check_deploy.ts [output.json]`. Confirm `og:home`, `og:writing`, `og:<slug>`, and `meta:article-tag:<slug>` report `"ok": true`.

## Gotchas
- If a page uses a custom WebP/JPEG cover image (`cover.*` or front matter `image`), `parsePngDimensions` will report `null` because it inspects PNG IHDR headers only.
