---
name: verify-yaml
description: Verify YAML syntax in data/ and content/ frontmatter plus the Hugo hugo.Data.profile contract using native Bun.YAML. Use when editing data/profile.yaml, adding Hugo data files, or authoring Markdown posts with YAML frontmatter.
---

# Verify YAML

Validates YAML files consumed by Hugo v0.158+ (`hugo.Data.*` under `data/` and YAML frontmatter under `content/`) using Bun's native `Bun.YAML.parse` API (zero npm dependencies). Also runs `hugo --gc --minify --cleanDestinationDir` when `hugo` and `hugo.toml` are available.

## Launch

No server required. Run directly from the repository root with Bun (`1.4.4+`).

## Doctor

Read-only check confirming Bun, native `Bun.YAML`, `data/profile.yaml`, and optional `hugo` availability:

```sh
bun --version && bun -e "console.log('Bun.YAML:', typeof Bun.YAML)" && test -f data/profile.yaml && (command -v hugo || echo "hugo: not installed (optional until site build)")
```

PowerShell:
```powershell
bun --version; bun -e "console.log('Bun.YAML:', typeof Bun.YAML)"; Test-Path data/profile.yaml; where.exe hugo 2>$null; if ($LASTEXITCODE -ne 0) { Write-Output "hugo: not installed (optional until site build)" }
```

Ready state: Bun version printed, `Bun.YAML: object`, `data/profile.yaml` exists.

## Drive

Run the YAML syntax and Hugo `hugo.Data.profile` contract checker from the repository root:

```sh
bun .agents/skills/verify-yaml/scripts/check_yaml.ts /tmp/verify-yaml-evidence.json
```

(On Windows PowerShell, pass `"$env:TEMP\verify-yaml-evidence.json"` as the output path.)

Pass condition: exit `0`, `"ok": true`, `"failed": 0`.

When `hugo` and `hugo.toml` exist, follow with:

```sh
hugo --gc --minify --cleanDestinationDir
```

## Evidence

Proof artifact saved outside the repository working tree:
- macOS/Linux: `/tmp/verify-yaml-evidence.json`
- Windows PowerShell: `$env:TEMP\verify-yaml-evidence.json`

Proof standard: run against the real `data/` and `content/` files in the workspace. Verify the evidence file exists after the run.

## Cleanup

No background processes, ports, or scratch files are created inside the repo. Do not delete the evidence file.

## Helpers

- [check_yaml.ts](scripts/check_yaml.ts): scans `data/**/*.{yaml,yml}` and YAML frontmatter (`---`) in `content/**/*.md`, parses each with native `Bun.YAML.parse`, and checks the `data/profile.yaml` Hugo contract (required profile fields, links, non-empty `experience`/`projects`/`education` arrays, and string `period` values). Invoke as `bun .agents/skills/verify-yaml/scripts/check_yaml.ts [output.json]`.
