# JSON-LD and profile parity

## Sub-features
- Valid `Person` and `WebSite` JSON-LD scripts in `<head>` on `/` generated via `jsonify | safeJS`.
- Explicit `og:image:width`, `og:image:height`, `og:image:alt`, and `twitter:image:alt` when an avatar is present.
- Homepage HTML and `/llms.txt` mirror `data/profile.yaml` (`name`, `role`, experience companies, projects, and stats).

## How to get to it (user POV)
Inspect page source on `/` for `<script type="application/ld+json">` and verify rendered copy matches `data/profile.yaml`.

## Driving it with `check_site.ts`
Run `bun .agents/skills/verify-site/scripts/check_site.ts <output.json>`. Confirm `jsonld-person`, `jsonld-website`, and `profile-parity` all report `"ok": true`.

## Gotchas
- Go's `html/template` double-escapes JSON inside `<script>` unless piped through `jsonify | safeJS`.
- Never hardcode personal strings in templates; always read from `hugo.Data.profile`.
