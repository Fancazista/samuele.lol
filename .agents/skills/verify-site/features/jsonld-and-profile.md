# JSON-LD and profile parity

## Sub-features
- Valid `Person` JSON-LD script in `<head>` generated via `jsonify | safeJS`.
- Homepage HTML and `/llms.txt` mirror `data/profile.yaml` (`name`, `role`, experience companies, projects, and stats).

## How to get to it (user POV)
Inspect page source on `/` for `<script type="application/ld+json">` and verify rendered copy matches `data/profile.yaml`.

## Driving it with `check_site.ts`
Run `bun .agents/skills/verify-site/scripts/check_site.ts <output.json>`. Confirm `jsonld-person` and `profile-parity` both report `"ok": true`.

## Gotchas
- Go's `html/template` double-escapes JSON inside `<script>` unless piped through `jsonify | safeJS`.
- Never hardcode personal strings in templates; always read from `hugo.Data.profile`.
