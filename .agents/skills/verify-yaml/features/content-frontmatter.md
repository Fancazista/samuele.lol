# Content YAML frontmatter

## Sub-features
- Validates `---`-delimited YAML frontmatter in every `content/**/*.md` file
- Safely skips TOML (`+++`) or frontmatter-less files

## How to get to it (user POV)
Add or edit a Markdown article under `content/writing/`.

## Driving it with `check_yaml.ts`
```powershell
bun .agents/skills/verify-yaml/scripts/check_yaml.ts "$env:TEMP\verify-yaml-evidence.json"
```
Expected end state: every `.md` file with YAML frontmatter reports `"kind": "frontmatter", "ok": true`.

## Gotchas
- Optional article frontmatter fields consumed by templates include `tags`, `image`, `repo`, `repoName`, `license`, and `programmingLanguage` (syntax-checked only; schema presence is enforced by `verify-writing`).
- In Hugo v0.146+, section indexes must be named `_index.md` (branch bundle), not `index.md` (leaf bundle), or child pages vanish.
