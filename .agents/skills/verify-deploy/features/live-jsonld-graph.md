# Live Schema.org JSON-LD graph

## Sub-features
- Homepage (`/`): `@graph` containing `ProfilePage`, `Person`, `WebSite`, and `SoftwareSourceCode`
- Writing archive (`/writing/`): `@graph` containing `CollectionPage`, `ItemList`, and `BreadcrumbList`
- Published articles (`/writing/<slug>/`): `@graph` containing `TechArticle` (`inLanguage: "en"`, `wordCount`, `timeRequired`, `1200x630` `image`) and `BreadcrumbList`
- Zero deprecated `HowTo` or `FAQPage` nodes on any checked page

## How to get to it (user POV)
Inspect `<script type="application/ld+json">` on the live deployed pages or paste the URL into Schema.org Validator / Google Rich Results Test.

## Driving it with `check_deploy.ts`
Run `bun .agents/skills/verify-deploy/scripts/check_deploy.ts [output.json]`. Confirm `jsonld:home`, `jsonld:writing`, and `jsonld:<slug>` report `"ok": true`.

## Gotchas
- Never emit `HowTo` (deprecated Sept 2023) or `FAQPage` (retired May 2026) in templates.
