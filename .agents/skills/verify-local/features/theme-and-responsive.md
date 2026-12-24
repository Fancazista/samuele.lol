# Theme switching and responsive layout

## Sub-features

- Three-state theme switcher in the footer (`light`, `dark`, `system`) with pre-paint initializer to avoid FOUC.
- Zero horizontal overflow across `1440x900`, `768x1024`, and `390x844`.
- Homepage, archive, and 404 pages load only `theme.js` (never `article.js`).

## How to get to it (user POV)

Open `http://127.0.0.1:4173/` and `http://127.0.0.1:4173/writing/pstack-antigravity/`.

## Driving it with browser tooling

1. Click `button[data-theme-value="light"]` and confirm `aria-pressed="true"` and white canvas (`rgb(255, 255, 255)`).
2. Click `button[data-theme-value="dark"]` and confirm `aria-pressed="true"` and black canvas (`rgb(0, 0, 0)`).
3. Verify `document.documentElement.scrollWidth <= window.innerWidth` at `390x844`.

## Gotchas

- Wide code blocks scroll inside `pre` (`overflow-x: auto`); page width must never expand.
- `static/_headers` enforces a strict inline script SHA-256 hash and `require-trusted-types-for 'script'`. Never add inline `<script>` blocks or `innerHTML` calls.
