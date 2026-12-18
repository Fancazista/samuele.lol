# `data/*.yaml` syntax

## Sub-features
- Strict YAML parsing for every `.yaml` and `.yml` file under `data/`
- Compatibility with Hugo v0.146+ `site.Data.<name>` lookup

## How to get to it (user POV)
Edit or add any file under `data/` (for example, `data/profile.yaml`).

## Driving it with `check_yaml.ts`
```powershell
bun .agents/skills/verify-yaml/scripts/check_yaml.ts "$env:TEMP\verify-yaml-evidence.json"
```
Expected end state: every file under `data/` reports `"kind": "data-yaml", "ok": true`.

## Gotchas
- `hugo` is not currently installed on this machine, so `Bun.YAML.parse` catches syntax errors immediately without requiring a Hugo binary.
- Tabs used for indentation or unquoted colons inside strings will fail parsing.
