# Standalone prose and URLs

## Sub-features
- `DESIGN.md` reads as a standalone design system for `samuele.lol`
- No external personal site or portfolio URLs cited inside `DESIGN.md`

## How to get to it (user POV)
Read the prose sections and Stitch generation notes in `DESIGN.md`.

## Driving it with `check_design.py`
```sh
python .agents/skills/verify-design/scripts/check_design.py DESIGN.md /tmp/verify-design-evidence.json
```
Expected end state: `"externalUrls": []` and exit `0`.

## Gotchas
- Allowed URLs are loaded dynamically from `data/profile.yaml` so forks only update their own profile data.
- This check catches `http(s)://` URLs, not bare unlinked domain names; scan manually or extend the regex if citing external sources becomes a risk.
