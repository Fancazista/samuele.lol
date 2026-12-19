# Feature map — verify-site

| Feature | File | Primary check |
|---|---|---|
| Build & emitted artifacts | [build-and-artifacts.md](build-and-artifacts.md) | `hugo --gc --minify --cleanDestinationDir` + `check_site.ts` |
| Avatar WebP & fallback | [avatar.md](avatar.md) | `check_site.ts` + browser check |
| Dual-theme switcher | [theme-switcher.md](theme-switcher.md) | Browser harness (Light/Dark/System + reload + reduced motion) |
| JSON-LD & profile parity | [jsonld-and-profile.md](jsonld-and-profile.md) | `check_site.ts` |
| Responsive layout | [responsive-layout.md](responsive-layout.md) | Browser harness (`1280x800` and `375x812`) |
