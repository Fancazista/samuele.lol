# Feature map (`verify-yaml`)

Verification targets for YAML data files and Hugo v0.158+ frontmatter in `samuele.lol`.

| Feature | File | Primary check |
| --- | --- | --- |
| `data/*.yaml` syntax | [data-yaml-syntax.md](data-yaml-syntax.md) | `Bun.YAML.parse` on all files in `data/` |
| `hugo.Data.profile` contract | [profile-schema.md](profile-schema.md) | Required fields and string `period` types |
| Content YAML frontmatter | [content-frontmatter.md](content-frontmatter.md) | `Bun.YAML.parse` on `---` blocks in `content/**/*.md` |
