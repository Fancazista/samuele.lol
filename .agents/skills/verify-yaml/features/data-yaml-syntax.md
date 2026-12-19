# `data/*.yaml` syntax

## Sub-features
- Strict YAML parsing for every `.yaml` and `.yml` file under `data/`
- Compatibility with Hugo v0.158+ `hugo.Data.<name>` lookup (`site.Data` was removed in v0.156+)

## How to get to it (user POV)
Edit or add any file under `data/` (for example, `data/profile.yaml`).

## Driving it with `check_yaml.ts`
```powershell
bun .agents/skills/verify-yaml/scripts/check_yaml.ts "$env:TEMP\verify-yaml-evidence.json"
```
Expected end state: every file under `data/` reports `"kind": "data-yaml", "ok": true`.

## Gotchas
- `Bun.YAML.parse` catches syntax errors quickly without invoking a Hugo build (optional follow-up: `hugo --gc --minify --cleanDestinationDir`).
- Tabs used for indentation or unquoted colons inside strings will fail parsing.
