# SEO, AEO, and GEO outputs

## Sub-features
- `TechArticle` JSON-LD on article pages (`layouts/_partials/jsonld.html`) emitted via `jsonify | safeJS`
- Open Graph `og:type="article"`, `article:published_time`, optional `article:modified_time`, and `article:author`
- `MARKDOWN` custom output format generating `/writing/<slug>/index.md` (`layouts/page.md`) and `<link rel="alternate" type="text/markdown">`
- Root RSS (`/index.xml`), section RSS (`/writing/index.xml`), and `/llms.txt` (`## Writing` section)

## How to get to it (user POV)
Inspect `<head>` metadata on `/writing/<slug>/`, fetch `/writing/<slug>/index.md`, `/writing/index.xml`, or `/llms.txt`.

## Driving it with `check_writing.ts`
- Empty state: `bun .agents/skills/verify-writing/scripts/check_writing.ts` asserts `exists:writing/index.xml` and `empty:llms-omits-writing`.
- Populated state: `bun .agents/skills/verify-writing/scripts/check_writing.ts --with-fixture` asserts `post:article-md-exists`, `post:article-md-content`, `post:og-type-article`, `post:alternate-markdown-link`, `post:jsonld-tech-article`, `post:writing-rss-contains-url`, `post:root-rss-contains-url`, and `post:llms-lists-entry`.

## Gotchas
- Always pipe JSON-LD dicts through `jsonify | safeJS` inside `<script type="application/ld+json">` so Go's `html/template` does not double-escape quotes.
- Taxonomy/term pages remain disabled (`disableKinds = ["taxonomy", "term"]`) in `hugo.toml`; tags are currently emitted in `TechArticle` `keywords` and Markdown output only.
