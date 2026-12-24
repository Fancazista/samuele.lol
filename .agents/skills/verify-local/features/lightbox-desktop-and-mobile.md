# Image lightbox (desktop, tablet, mobile)

## Sub-features

- Click or keyboard activation (`Enter` / `Space`) on non-linked article images opens `<dialog id="lightbox" closedby="any">`.
- Loads full-resolution source file (`data-full-src`) on open while article prose serves `640w` / `1360w` lossless WebP.
- Desktop pointer controls (`−`, `100%`, `+`, `close`) float inline at the top right; coarse-pointer touch devices hide zoom buttons and show only `close`.
- Caption floats along the bottom edge with safe-area insets.
- Zoom `1x` to `4x` via buttons, wheel (cursor-centered), double-click, double-tap, pinch-to-zoom, and `+` / `-` / `0` keys.
- Clamped pan when zoomed; swipe-down dismiss at `1x`.
- Click anywhere outside `button` and `.lightbox-img`, click `close`, or press `Escape` to dismiss smoothly with no layout jump.

## How to get to it (user POV)

Open `http://127.0.0.1:4173/writing/pstack-antigravity/` and click or press `Enter` on the first diagram (`img[data-zoomable]`).

## Driving it with browser tooling

1. **Desktop (`1440x900`)**:
   - Confirm all 4 buttons sit on one horizontal row at the top right with `24px` or more margin inside the viewport.
   - Click `+` twice (`200%`), confirm dialog stays open; test keyboard `-` (`150%`) and `0` (`100%`).
   - Click dark space outside `.lightbox-img` and confirm dialog closes (`open === null`).
   - Re-open and press `Escape`; confirm smooth fade with no image flash or centered-button jump.
2. **Tablet (`768x1024`) and Mobile (`390x844`)**:
   - Confirm `.lightbox-img` fills ~`100%` viewport width (`x: 0` on mobile, zero side padding).
   - Confirm `.lightbox-bar` floats top-right and `.lightbox-caption` floats bottom edge with zero horizontal overflow.
   - Tap outside image (above or below) and confirm dialog closes.

## Gotchas

- Desktop headless browsers report `pointer: fine`, so `@media (pointer: coarse)` hiding of zoom buttons must be verified with touch emulation or a physical phone/tablet.
- Do not add `transition-behavior: allow-discrete` or `overlay` exit transitions back to `dialog.lightbox`; exiting via `[data-closing]` before `dialog.close()` prevents Chromium from dropping `display: flex` and clearing `img.src` mid-fade.
- Linked images (such as the Colab badge inside `<a>`) are intentionally excluded from `data-zoomable`.
