# `hugo.Data.profile` contract

## Sub-features
- Required `profile` fields: `name`, `role`, `about`, `email` (optional `location` is also consumed by homepage, `/llms.txt`, JSON-LD, and OG cover)
- Required `profile.links` fields: `github`, `x`, `email`
- Non-empty arrays: `experience`, `projects`, `education`
- Every entry has a string `period` (prevents Hugo integer coercion on bare years like `2026`)

## How to get to it (user POV)
Edit `data/profile.yaml`, which feeds the homepage templates via `hugo.Data.profile`.

## Driving it with `check_yaml.ts`
```powershell
bun .agents/skills/verify-yaml/scripts/check_yaml.ts "$env:TEMP\verify-yaml-evidence.json"
```
Expected end state: `"kind": "profile-contract", "ok": true` with entry counts in `details`.

## Gotchas
- Bare numeric years like `period: 2026` parse as integers instead of strings; quote them as `period: "2026"`.
- Keep all copy in English per `GEMINI.md`.
