# Responsive layout

## Sub-features
- Single centered `680px` column on desktop.
- Two-column `120px 1fr` timeline grid collapsing cleanly to single column below `640px`.
- Zero horizontal overflow, zero CLS, and zero console errors on `/` and `/404.html`.

## How to get to it (user POV)
Open `/` at desktop width (`1280x800`) and mobile width (`375x812`), and visit `/404.html`.

## Driving it with browser
Check `document.documentElement.scrollWidth <= window.innerWidth` at both `1280x800` and `375x812`, verify `PerformanceObserver` (`layout-shift`) reports `0`, confirm `0` console errors, and verify `/404.html` renders `404` and `← back`.

## Gotchas
- Adding an inline SVG `<link rel="icon">` avoids spurious `/favicon.ico` 404 console errors in Chromium.
