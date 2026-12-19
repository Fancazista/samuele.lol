# JSON-LD and profile parity

## Sub-features
- Single `@graph` JSON-LD script in `<head>` on `/` generated via `jsonify | safeJS` containing `ProfilePage`, `Person` (with `address`, `email`, `sameAs`, `image`, and `knowsAbout` derived from `data/profile.yaml`), `WebSite` (`inLanguage: "en"`, `publisher`), and `SoftwareSourceCode` entries for projects with `https://github.com/` URLs. No deprecated `HowTo` or `FAQPage` types.
- Build-time `1200x630` OG cover image (`og/home.png`) resolved via `layouts/_partials/og-image.html` with `twitter:card="summary_large_image"`, `og:image`, `og:image:width`, `og:image:height`, `og:image:type`, `og:image:alt`, `twitter:image`, and `twitter:image:alt` (avatar is only the fallback if `$og` is `false`).
- Homepage HTML mirrors `data/profile.yaml` (`name`, `role`, experience companies, projects, and stats).

## How to get to it (user POV)
Inspect page source on `/` for `<script type="application/ld+json">` and Open Graph `<meta>` tags, and verify rendered copy matches `data/profile.yaml`.

## Driving it with `check_site.ts`
Run `bun .agents/skills/verify-site/scripts/check_site.ts <output.json>`. Confirm `jsonld-no-deprecated-types`, `jsonld-profile-page`, `jsonld-person`, `jsonld-website`, `jsonld-software-source-code`, `og-cover-home`, and `profile-parity` all report `"ok": true`.

## Gotchas
- Go's `html/template` double-escapes JSON inside `<script>` unless piped through `jsonify | safeJS`.
- Never hardcode personal strings in templates; always read from `hugo.Data.profile`.
