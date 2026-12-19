# SEO, AEO, and GEO outputs

## Sub-features
- `@graph` JSON-LD (`layouts/_partials/jsonld.html`) emitted via `jsonify | safeJS`:
  - Archive (`/writing/`): `CollectionPage`, `ItemList`, `BreadcrumbList`, `Person`/`WebSite` refs.
  - Articles (`/writing/<slug>/`): `TechArticle` (`inLanguage: "en"`, `wordCount`, `timeRequired`, `keywords`, `image` as `1200x630` `ImageObject`, optional front-matter `about` → `SoftwareSourceCode`), `BreadcrumbList`, `Person`/`WebSite` refs.
- Open Graph `og:type="article"`, `article:published_time`, optional `article:modified_time`, `article:author`, `article:tag`, and `1200x630` OG cover (`layouts/_partials/og-image.html`, `twitter:card="summary_large_image"`).
- `MARKDOWN` custom output format generating `/writing/<slug>/index.md` (`layouts/page.md`) and `<link rel="alternate" type="text/markdown">`
- Root RSS (`/index.xml`), section RSS (`/writing/index.xml`), and `/llms.txt` (`## Writing` section)

## How to get to it (user POV)
Inspect `<head>` metadata on `/writing/` and `/writing/<slug>/`, fetch `/writing/<slug>/index.md`, `/writing/index.xml`, or `/llms.txt`.

## Driving it with `check_writing.ts`
- Default run (`bun .agents/skills/verify-writing/scripts/check_writing.ts`) asserts `exists:writing/index.xml`, `archive:og-cover`, `archive:jsonld-collection`, and automatically verifies empty-state (`empty:llms-omits-writing`) or populated outputs (`post:article-md-exists`, `post:article-md-content`, `post:og-type-article`, `post:og-cover`, `post:article-tag-meta`, `post:alternate-markdown-link`, `post:jsonld-tech-article`, `post:writing-rss-contains-url`, `post:root-rss-contains-url`, `post:llms-lists-entry`).
- Add `--with-fixture` to test a temporary post in an isolated build directory.

## Gotchas
- Always pipe JSON-LD dicts through `jsonify | safeJS` inside `<script type="application/ld+json">` so Go's `html/template` does not double-escape quotes.
- Taxonomy/term pages remain disabled (`disableKinds = ["taxonomy", "term"]`) in `hugo.toml`; tags are emitted in `TechArticle` `keywords`, `<meta property="article:tag">`, and Markdown output.
