# Feature map (`verify-design`)

Verification targets for the `samuele.lol` design system specification (`DESIGN.md`).

| Feature | File | Primary check |
| --- | --- | --- |
| Token schema and lint | [tokens-and-lint.md](tokens-and-lint.md) | `design.md.exe lint` and `export --format css-vars` |
| Dual-theme WCAG contrast | [wcag-contrast.md](wcag-contrast.md) | `scripts/check_design.py` contrast checks |
| Standalone prose and URLs | [standalone-prose.md](standalone-prose.md) | `scripts/check_design.py` external URL check |
