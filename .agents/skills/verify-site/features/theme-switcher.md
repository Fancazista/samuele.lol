# Dual-theme switcher

## Sub-features
- Pre-paint inline script prevents FOUC using `localStorage` key `theme` (`light`, `dark`, `system`, default `system`).
- 3-state footer switcher updates `<html class="dark">`, `data-theme-preference`, and `aria-pressed`.
- `prefers-reduced-motion: reduce` stops `.cursor` animation and body/link transitions.

## How to get to it (user POV)
Scroll to the footer and click `Light`, `Dark`, or `System`. Reload the page to confirm persistence.

## Driving it with browser
Click `button[aria-label="Dark"]`, `button[aria-label="Light"]`, and `button[aria-label="System"]`. Verify `localStorage.getItem('theme')`, `<html class="dark">`, `data-theme-preference`, `aria-pressed="true"`, and computed `body` background (`rgb(0, 0, 0)` / `rgb(255, 255, 255)`). Reload after setting Dark and Light. Emulate `prefers-reduced-motion: reduce` and confirm `.cursor` `animation-name === "none"` and `body` `transition-duration === "0s"`.

## Gotchas
- Test with a real reload after setting `dark` and `light`; checking only the click handler misses pre-paint FOUC bugs.
