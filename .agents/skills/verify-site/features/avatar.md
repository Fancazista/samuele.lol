# Avatar WebP and fallback

## Sub-features
- Center-cropped `168x168` WebP emitted under `public/images/` via Hugo Pipes (`partialCached "avatar.html"`).
- Rendered at `width="84" height="84"` with `alt` from `hugo.Data.profile.profile.name`, `fetchpriority="high"`, `decoding="async"`.
- Automatic initials fallback when `assets/images/avatar.*` is absent.

## How to get to it (user POV)
Load `/` and view the circular `.avatar` image at the top left of the identity header.

## Driving it with `check_site.ts` and browser
Run `check_site.ts` to confirm `avatar-webp` (or `avatar-fallback`). In the browser, confirm `naturalWidth === 168`, `naturalHeight === 168`, rendered size `84x84`, `border-radius: 9999px`, HTTP `200`, and zero distortion in both light and dark modes.

## Gotchas
- Keep source image extensions supported by Hugo Pipes (`.jpg`, `.jpeg`, `.png`, `.webp`).
- Personal avatar images under `assets/images/` are all rights reserved (outside MIT).
