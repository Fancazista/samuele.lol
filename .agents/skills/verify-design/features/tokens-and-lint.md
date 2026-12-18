# Token schema and lint

## Sub-features
- Valid YAML frontmatter (`version: alpha`, `colors`, `typography`, `rounded`, `spacing`, `components`)
- Zero orphaned color tokens (every dark and `light-*` token referenced by a component)
- Valid CSS custom properties export (`--format css-vars`)

## How to get to it (user POV)
Open `DESIGN.md` in the repo root and inspect the YAML frontmatter between the opening and closing `---` lines.

## Driving it with `design.md`
```sh
design.md lint DESIGN.md
design.md export DESIGN.md --format css-vars
```
Expected end state: `lint` exits `0` with `errors: 0` and `warnings: 0`; `export` exits `0` and emits valid CSS variables.

## Gotchas
- Adding `light-*` color tokens without referencing them in component variants triggers `orphaned-tokens` warnings.
- Only documented component properties (`backgroundColor`, `textColor`, `typography`, `rounded`, `padding`, `size`, `height`, `width`) pass without unknown-property warnings.
