---
name: verify-design
description: Verify the DESIGN.md design system specification using Google's design.md CLI and a stdlib Python contrast/URL checker. Use when editing DESIGN.md, updating colors/typography/components, or auditing design tokens before building Hugo templates.
---

# Verify design

The repository currently holds design and data specs (`DESIGN.md`, `data/profile.yaml`, `GEMINI.md`) with no Hugo templates or `hugo.toml` yet. This skill verifies `DESIGN.md` directly on any OS. Once Hugo templates exist, extend this skill with live browser checks.

## Launch

There is no dev server for `DESIGN.md`. Run checks from the repository root using:
- `design.md` on `PATH` (Google's `design.md` CLI)
- `python` or `python3` (stdlib only, no virtualenv or third-party packages)

## Doctor

Read-only check that required tools and the target file exist:

```sh
ls DESIGN.md && design.md --help | head -n 2 && python3 --version 2>/dev/null || python --version
```

PowerShell:
```powershell
Test-Path DESIGN.md; design.md --help | Select-Object -First 2; python --version
```

Ready state: `DESIGN.md` exists, CLI usage banner printed, Python 3.x printed.

## Drive

Run all three checks from the repository root:

1. **Schema and token lint:**
   ```sh
   design.md lint DESIGN.md
   ```
   Pass condition: exit `0`, `"errors": 0`, `"warnings": 0`.

2. **CSS custom properties export check:**
   ```sh
   design.md export DESIGN.md --format css-vars
   ```
   Pass condition: exit `0` with emitted `:root` CSS custom properties covering color, typography, rounded, and spacing tokens.

3. **WCAG AA contrast and standalone-prose check:**
   ```sh
   python .agents/skills/verify-design/scripts/check_design.py DESIGN.md verify-design-evidence.json
   ```
   (Use `python3` on macOS/Linux if `python` is absent, and point the output path to your OS temp directory such as `/tmp/verify-design-evidence.json` or `"$env:TEMP\verify-design-evidence.json"`.)
   Pass condition: exit `0`, `"ok": true`, `"failures": []`.

## Evidence

Save proof artifacts outside the repository working tree so they survive cleanup and stay untracked:
- macOS/Linux: `/tmp/verify-design-evidence.json`
- Windows PowerShell: `$env:TEMP\verify-design-evidence.json`

Proof standard: run against the real `DESIGN.md` file in the workspace. When editing tokens, snapshot the prior version to a temp file and run `design.md diff <prev> DESIGN.md` to confirm `"regression": false`.

## Cleanup

No background processes or ports are opened. Remove only scratch snapshots you created, never the evidence file.

## Helpers

- [check_design.py](scripts/check_design.py): parses `DESIGN.md` YAML frontmatter colors, verifies WCAG AA (`>= 4.5:1`) for 15 dark and light foreground/background pairs, and derives allowed URLs dynamically from `data/profile.yaml` so forks work without editing the script. Invoke as `python .agents/skills/verify-design/scripts/check_design.py DESIGN.md <optional-output.json>`.
