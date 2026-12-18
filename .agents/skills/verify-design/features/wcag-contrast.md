# Dual-theme WCAG contrast

## Sub-features
- Dark mode text tokens on `#000000` canvas and `#1a1a1a` code surface (`>= 4.5:1`)
- Light mode text tokens on `#ffffff` canvas and `#f5f5f5` code surface (`>= 4.5:1`)
- Error tokens in both dark (`#f87171`) and light (`#dc2626`) modes

## How to get to it (user POV)
Inspect the `colors` block and `Colors` section in `DESIGN.md` for dark and light palette pairs.

## Driving it with `check_design.py`
```powershell
python .agents/skills/verify-design/scripts/check_design.py DESIGN.md "$env:TEMP\verify-design-evidence.json"
```
Expected end state: exit `0`, `"ok": true`, all 15 pairs have `"pass": true`.

## Gotchas
- `#737373` on `#000000` measures `4.43:1` (fails AA). Keep muted dark text at `#888888` (`5.92:1`) or lighter.
- The script parses `colors:` from YAML frontmatter using stdlib regex; keep one `key: '#rrggbb'` token per line indented under `colors:`.
