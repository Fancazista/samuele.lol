---
version: alpha
name: samuele.lol
description: Dual-theme (dark, light, system) editorial developer portfolio and technical publication pairing single-column Inter prose with Geist Mono terminal structure and a minimal theme switcher.
colors:
  background: '#000000'
  surface: '#000000'
  surface-dim: '#000000'
  surface-bright: '#1a1a1a'
  surface-container-lowest: '#000000'
  surface-container-low: '#0a0a0a'
  surface-container: '#0d0d0d'
  surface-container-high: '#1a1a1a'
  surface-container-highest: '#1f1f1f'
  on-background: '#ededed'
  on-surface: '#ededed'
  on-surface-variant: '#a1a1a1'
  outline: '#888888'
  outline-variant: '#1f1f1f'
  surface-tint: '#ededed'
  primary: '#ffffff'
  on-primary: '#000000'
  primary-container: '#1a1a1a'
  on-primary-container: '#ededed'
  secondary: '#a1a1a1'
  on-secondary: '#000000'
  secondary-container: '#0d0d0d'
  on-secondary-container: '#a1a1a1'
  tertiary: '#888888'
  on-tertiary: '#000000'
  error: '#f87171'
  on-error: '#000000'
  light-background: '#ffffff'
  light-surface-container: '#f5f5f5'
  light-outline-variant: '#e5e5e5'
  light-on-surface: '#171717'
  light-primary: '#000000'
  light-secondary: '#333333'
  light-tertiary: '#666666'
  light-error: '#dc2626'
typography:
  article-title:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: -0.02em
  identity-title:
    fontFamily: Geist Mono
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: -0.01em
  section-heading:
    fontFamily: Geist Mono
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.43
    letterSpacing: 0em
  body-base:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0em
  body-emphasis:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.6
    letterSpacing: 0em
  meta-mono:
    fontFamily: Geist Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
  code-inline:
    fontFamily: Geist Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.54
    letterSpacing: 0em
rounded:
  none: 0px
  sm: 4px
  DEFAULT: 6px
  md: 8px
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  gutter: 24px
  margin-mobile: 20px
  margin-desktop: 48px
  container-max: 680px
  timeline-col: 120px
  toc-width: 216px
  toc-gap: 40px
components:
  nav-link:
    textColor: '{colors.tertiary}'
    typography: '{typography.meta-mono}'
  nav-link-hover:
    textColor: '{colors.primary}'
  code-block:
    backgroundColor: '{colors.surface-container-high}'
    textColor: '{colors.on-surface}'
    typography: '{typography.code-inline}'
    rounded: '{rounded.md}'
    padding: 16px
  code-inline:
    backgroundColor: '{colors.surface-container-high}'
    textColor: '{colors.on-surface}'
    typography: '{typography.code-inline}'
    rounded: '{rounded.sm}'
    padding: 4px
  list-dash-item:
    textColor: '{colors.on-surface}'
    typography: '{typography.body-base}'
  social-icon:
    textColor: '{colors.on-surface}'
    size: 18px
  social-icon-hover:
    textColor: '{colors.tertiary}'
  theme-switcher-button:
    textColor: '{colors.tertiary}'
    rounded: '{rounded.sm}'
    padding: 6px
  theme-switcher-active:
    backgroundColor: '{colors.surface-container-high}'
    textColor: '{colors.primary}'
    rounded: '{rounded.sm}'
    padding: 6px
  page-light:
    backgroundColor: '{colors.light-background}'
    textColor: '{colors.light-secondary}'
    typography: '{typography.body-base}'
  code-block-light:
    backgroundColor: '{colors.light-surface-container}'
    textColor: '{colors.light-on-surface}'
    typography: '{typography.code-inline}'
    rounded: '{rounded.md}'
    padding: 16px
  divider-light:
    backgroundColor: '{colors.light-outline-variant}'
    height: 1px
  nav-link-light:
    textColor: '{colors.light-tertiary}'
    typography: '{typography.meta-mono}'
  nav-link-light-hover:
    textColor: '{colors.light-primary}'
  error-notice-light:
    textColor: '{colors.light-error}'
    typography: '{typography.meta-mono}'
  reading-progress-track:
    backgroundColor: '{colors.outline-variant}'
    height: 2px
  reading-progress-fill:
    backgroundColor: '{colors.primary}'
    height: 2px
  reading-progress-track-light:
    backgroundColor: '{colors.light-outline-variant}'
    height: 2px
  reading-progress-fill-light:
    backgroundColor: '{colors.light-primary}'
    height: 2px
  toc-link:
    textColor: '{colors.tertiary}'
    typography: '{typography.meta-mono}'
  toc-link-active:
    textColor: '{colors.primary}'
    typography: '{typography.meta-mono}'
  toc-link-light:
    textColor: '{colors.light-tertiary}'
    typography: '{typography.meta-mono}'
  toc-link-light-active:
    textColor: '{colors.light-primary}'
    typography: '{typography.meta-mono}'
  lightbox-button:
    backgroundColor: '{colors.surface-container-high}'
    textColor: '{colors.on-surface}'
    typography: '{typography.meta-mono}'
    rounded: '{rounded.sm}'
    padding: 6px
  lightbox-button-light:
    backgroundColor: '{colors.light-surface-container}'
    textColor: '{colors.light-on-surface}'
    typography: '{typography.meta-mono}'
    rounded: '{rounded.sm}'
    padding: 6px
---

# Design System: samuele.lol

## Visual theme and atmosphere

`samuele.lol` is a minimal personal portfolio and technical writing publication for Samuele Lucariello with full dark, light, and system theme support. It combines a flat single-column layout, circular avatar anchor, two-column timeline rhythm, and comfortable `Inter` reading prose with `Geist Mono` structural typography, a bold identity title paired with a blinking block cursor, lowercase section headings and navigation, dash-prefixed compact lists, dual light/dark surface tokens, and a three-state footer theme switcher (`light`, `dark`, `system`).

The atmosphere is quiet, direct, and builder-focused. Content opens inside one centered column with no hero banners, cards, gradients, or drop shadows. Hierarchy comes from tonal contrast, a disciplined two-font split between editorial sans and monospace, and predictable vertical spacing. Client-side JavaScript stays limited to the theme switcher, its inline pre-paint initializer, and an article-only script for reading progress, table-of-contents scrollspy, and the native `<dialog>` image lightbox.

## Colors

Every neutral color is achromatic so prose and code hold focus in both themes. All visible text tokens pass WCAG AA contrast (`>= 4.5:1`) against both the root canvas and the code surface in their respective mode.

### Dark mode (`.dark` class on `<html>`)
* **Obsidian Void (`#000000`)** is the root page background and default surface across the homepage, writing archive, and article pages.
* **Deep Graphite (`#0d0d0d`)** is a subtle recessed container token available when separation below `#1a1a1a` is needed.
* **Carbon Surface (`#1a1a1a`)** is the background for fenced code blocks, inline code spans, and the active theme-switcher button tint in dark mode.
* **Graphite Hairline (`#1f1f1f`)** is a 1px structural divider for code block borders, horizontal rules inside articles, and table dividers.
* **Pure Stark White (`#ffffff`)** marks the highest emphasis state: homepage profile name, link hover and focus text, and the keyboard focus ring (`2px solid #ffffff` with `2px` offset).
* **Crisp Off-White (`#ededed`)** is the default color for headings, entry titles, links at rest, bold terms inside prose, and footer icon marks (`17.94:1` on `#000000`, `14.87:1` on `#1a1a1a`).
* **Soft Silver (`#a1a1a1`)** is used for body prose, the About summary, experience and project descriptions, and article paragraphs (`8.13:1` on `#000000`, `6.74:1` on `#1a1a1a`).
* **Neutral Slate (`#888888`)** is used for timeline dates, dot-separated tech stacks, dash list markers (`-`), lowercase nav links at rest, external link arrows, and captions (`5.92:1` on `#000000`, `4.91:1` on `#1a1a1a`). This replaces `#737373`, which measured `4.43:1` on `#000000` and sat slightly below WCAG AA.
* **Muted Coral (`#f87171`)** is reserved for genuine error states such as 404 notices or syntax error tokens inside Chroma code blocks (`7.59:1` on `#000000`).

### Light mode (`:root` default when `.dark` is absent)
* **Pure Paper (`#ffffff`)** is the root page background and default surface in light mode.
* **Soft Fog (`#f5f5f5`)** is the background for fenced code blocks, inline code spans, and the active theme-switcher button tint in light mode.
* **Cloud Hairline (`#e5e5e5`)** is a 1px structural divider for code block borders, horizontal rules inside articles, and table dividers.
* **Absolute Ink (`#000000`)** marks the highest emphasis state: homepage profile name, link hover and focus text, and the keyboard focus ring (`2px solid #000000` with `2px` offset) (`21.0:1` on `#ffffff`).
* **Near Black (`#171717`)** is the default color for headings, entry titles, links at rest, bold terms inside prose, and footer icon marks (`17.93:1` on `#ffffff`).
* **Charcoal Prose (`#333333`)** is used for body prose, descriptions, and article paragraphs (`12.63:1` on `#ffffff`, `11.59:1` on `#f5f5f5`).
* **Muted Pewter (`#666666`)** is used for timeline dates, dot-separated tech stacks, dash list markers (`-`), lowercase nav links at rest, external link arrows, and captions (`5.74:1` on `#ffffff`, `5.27:1` on `#f5f5f5`).
* **Signal Crimson (`#dc2626`)** is reserved for genuine error states in light mode (`4.83:1` on `#ffffff`).

### Theme resolution and CSS custom properties
* Map all semantic colors to CSS custom properties on `:root` (light) and `:root.dark` (dark).
* Store the user choice in `localStorage` under `theme` with values `light`, `dark`, or `system` (default `system`).
* Run a minimal inline script in `<head>` before first paint to read `localStorage` (falling back to `prefers-color-scheme: dark`), apply or remove `.dark` on `<html>`, and set `data-theme-preference`.
* Provide a build-time Hugo Chroma theme pair (or CSS variable Chroma classes) so code blocks remain readable in both light and dark modes with zero client-side highlighting JS.

## Typography rules

Two font families split editorial reading from terminal structure. `Inter` carries sentences meant to be read smoothly. `Geist Mono` carries identity chrome, headings, dates, navigation, list prefixes, and code.

### Font families
* **Editorial Sans (`Inter`, fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`)** handles article titles, entry titles, prose descriptions, and long-form article bodies.
* **Terminal Monospace (`Geist Mono`, fallback `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`)** handles the homepage name, lowercase section headings, inline nav links, timeline dates, dash markers, inline code, and fenced code blocks.

### Scale and weights
* **Article Title (`h1` on post pages):** `24px`, `Inter` SemiBold (`600`), line-height `1.33`, tracking `-0.02em`, primary heading ink (`#ededed` dark / `#171717` light).
* **Identity Name (`h1` on homepage):** `16px`, `Geist Mono` Bold (`700`), line-height `1.5`, tracking `-0.01em`, stark ink (`#ffffff` dark / `#000000` light), followed immediately by a pure-CSS blinking block cursor (`█`).
* **Section Headings (`h2`):** `14px`, `Geist Mono` SemiBold (`600`), line-height `1.43`, lowercase (`about`, `experience`, `projects`, `focus`, `writing`, `links`), primary heading ink.
* **Body Prose and Entry Titles:** `15px`, `Inter`, line-height `1.6`. Entry titles and link labels use Medium (`500`) in primary heading ink; descriptions and paragraphs use Regular (`400`) in body prose ink (`#a1a1a1` dark / `#333333` light).
* **Metadata, Dates, and Navigation:** `13px`, `Geist Mono` Regular (`400`), line-height `1.5`, muted ink (`#888888` dark / `#666666` light). Timeline dates apply `font-variant-numeric: tabular-nums`.
* **Inline and Block Code:** `13px`, `Geist Mono` Regular (`400`), line-height `1.54`, primary heading ink on code surface (`#1a1a1a` dark / `#f5f5f5` light).

### Readability rules
* Body prose is constrained to `<= 65ch`.
* Section headings, nav items, and short metadata labels use **lowercase**. Article titles, company names, and body sentences use standard sentence case.
* No text falls below `13px`. No tracked-out `ALL CAPS` kickers appear anywhere.

## Elevation and depth

This design system is flat in both modes. Elements sit directly on the root canvas (`#000000` dark / `#ffffff` light) with zero drop shadows, zero blur, and zero backdrop filters.

* Depth is conveyed only through the subtle luminance step to the code surface (`#1a1a1a` dark / `#f5f5f5` light), optionally bounded by a 1px hairline border (`#1f1f1f` dark / `#e5e5e5` light).
* Hover states change text color or subtle button background tint only. They never lift, scale, or add a card background.

## Shapes

Corners stay tight and technical across all elements.

* **Page layout and timeline rows:** sharp edges (`0px`).
* **Inline code and theme-switcher buttons:** `4px` radius (`rounded.sm`).
* **Org and project marks (`24px x 24px`):** `6px` radius (`rounded.DEFAULT`).
* **Fenced code blocks and article images:** `8px` radius (`rounded.md`).
* **Homepage avatar:** full circle (`9999px`, `rounded.full`), crisp edge, no ring or shadow.

## Components

### Identity header (homepage)
* Horizontal flex row with a `20px` gap and vertical center alignment. Opens directly at the top of the column with no top navbar or hero banner.
* Circular avatar (`76px x 76px` to `84px x 84px`) anchors the left side.
* Right stack contains:
  * Profile name (`h1`, `Geist Mono` `16px` Bold, stark ink) with an inline blinking block cursor (`█`) implemented in pure CSS (`@keyframes cursor-blink { 0%, 50% { opacity: 1 } 51%, 100% { opacity: 0 } }`, `1s infinite`, disabled under `prefers-reduced-motion`).
  * One-line subtitle (`Inter` `15px` Regular in body prose ink, or terse lowercase role and location in `Geist Mono` `13px` muted ink).
  * Single inline text nav (`writing`, `projects`, `links`) in `Geist Mono` `13px` muted ink, transitioning to stark ink on hover.

### Timeline entries (experience and projects)
* Two-column CSS grid per entry: `120px` left column for the date range (`Geist Mono` `13px` muted ink, `tabular-nums`), and `1fr` right column for content.
* Right column holds:
  * Optional `24px x 24px` monochrome org or project mark aligned inline beside the title.
  * Entry title (`Inter` `15px` Medium, primary heading ink) with optional role suffix in muted ink or subtle external `↗` arrow (brightening to stark ink on hover).
  * Concise description (`Inter` `15px` Regular, body prose ink, 1 to 3 lines).
  * Optional dot-separated stack (`Hugo • Go • CSS`, `Geist Mono` `13px` muted ink).
* Completely flat on the root canvas.

### Compact dash lists (focus and interests)
* Used for short, undated lists such as `focus` or `interests`.
* Single-column vertical list (`4px` to `8px` row gap) where each row displays a muted literal hyphen prefix (`-` in `Geist Mono`, `8px` right margin) followed by the item label in `Inter` `15px`.

### Writing index
* Homepage preview shows the latest 4 to 5 posts in the same `120px 1fr` timeline grid (`YYYY-MM-DD` date in `Geist Mono` muted ink on the left, title in `Inter` primary heading ink and optional one-line summary in body prose ink on the right).
* Section heading `writing` pairs with a muted inline `all posts →` link in `Geist Mono` `13px`.
* Full archive (`/writing/`) uses the same centered column, a minimal `← back` link in `Geist Mono`, an `h1` title, and the chronological list.

### Article reading view and code blocks
* Single `← back` text link at the top (`Geist Mono` `13px` muted ink, hover stark ink). No sticky navbar or popup.
* Thin `2px` fixed top reading progress bar with a hairline track and stark ink fill. CSS drives it with `animation-timeline: scroll(root block)` and JavaScript falls back with `requestAnimationFrame` when unsupported. It hides when the wide-desktop right-side outline is visible so only one progress indicator appears at a time.
* Article `h1` (`Inter` `24px` SemiBold) followed immediately by one metadata line (date and reading time, `Geist Mono` `13px` muted ink).
* On wide desktop (`>= 1160px`), an optional right-side sticky outline (`on this page`, `216px` wide, `40px` outside the centered `680px` reading column) displays Hugo's build-time `h2` and `h3` `.TableOfContents` with `Geist Mono` `13px` links. The active link shows a `2px` left accent border and bold ink via `scroll-target-group` and `:target-current`, with an `IntersectionObserver` fallback. The outline header shows the percentage read (`53%`) above a `2px` progress meter. Below `1160px`, it hides so the single reading column stays centered.
* Subheadings (`h2` `16px` Medium, `h3` `15px` Medium) with `32px` and `24px` top spacing, `24px` `scroll-margin-top`, and `tabindex="-1"` via Hugo's heading render hook for keyboard anchor jumps.
* Inline links use primary heading ink with a `1px` underline in muted ink (`text-underline-offset: 3px`), brightening to stark ink on hover.
* Blockquotes use a `2px solid` hairline left border, `16px` left padding, and muted prose text.
* Inline code uses the code surface (`#1a1a1a` dark / `#f5f5f5` light), `1px` hairline border, `4px` radius, and `2px 5px` padding.
* Fenced code blocks use the code surface, `1px` hairline border, `8px` radius, `16px` padding, horizontal overflow scrolling, and build-time Hugo Chroma highlighting.
* Images and diagrams span the column width with `8px` rounded corners and an optional `Geist Mono` `13px` muted caption directly below. Non-linked article images open on click, `Enter`, or `Space` in a flat full-screen native `<dialog closedby="any">` lightbox that matches the active theme and loads the full-resolution source image (`data-full-src`) when available. On phones and tablets, the image fills the screen edge to edge with overlaid controls and a bottom overlaid caption using safe-area insets. On pointer devices, all four `Geist Mono` `13px` controls (`−`, `100%`, `+`, `close`) float at the top right; on coarse-pointer touch devices, only `close` appears while pinch, double-tap, pan, and swipe-down handle gestures. The dialog uses `@starting-style` fade and scale entry transitions, `[data-closing]` fade and scale exit transitions, and contains modal scroll with `overscroll-behavior: contain`. Keyboard shortcuts cover `+`, `-`, `0`, and `Escape`, and clicking anywhere outside the image dismisses the dialog.

### Theme switcher (footer)
* A compact horizontal row (`gap: 4px`) of three monochrome icon buttons labeled `Light` (sun), `Dark` (moon), and `System` (monitor) with matching `aria-label`, `title`, and `aria-pressed` attributes.
* Each button uses `6px` padding (`p-1.5`), `4px` rounded corners (`rounded.sm`), and `16px` icon strokes.
* Inactive buttons render in foreground ink at `40%` opacity and transition to full foreground on hover.
* The active button renders in full foreground ink on a `10%` foreground background tint (approximated by `#1a1a1a` dark / `#f5f5f5` light in tokens).

### Footer
* Balanced single horizontal flex row (`justify-content: space-between`, `align-items: center`), separated by `48px` top spacing.
* Left side holds minimal monochrome social icons (`18px x 18px`, GitHub, X, Email) and optional terse `rss` / `llms.txt` links in `Geist Mono` `13px` muted ink.
* Right side holds the 3-state theme switcher (`Light`, `Dark`, `System`).

## Layout principles

### Grid and container
* **Single centered column:** `max-width: 680px`, centered with `margin-inline: auto`.
* **Two-column entry grid:** `grid-template-columns: 120px 1fr` with `24px` column gap on desktop (`>= 640px`).
* **Consistent left axis:** Header, about, experience, projects, focus, writing, articles, and footer share the same left edge.

### Whitespace rhythm
* Base unit is `4px` (`4px`, `8px`, `16px`, `24px`, `32px`, `48px`, `64px`).
* Page padding is `64px` to `96px` top and bottom on desktop, `40px` to `64px` on mobile, and `20px` horizontal edge padding on mobile.
* Major sections separate by `48px` (`3rem`).
* Timeline entries separate by `24px` to `32px`; lines inside an entry separate by `4px` to `8px`.

### Responsive behavior
* Below `640px`, the `120px 1fr` timeline grid collapses to a single column (`1fr`, `4px` gap), placing the monospace date directly above the entry title.
* Keyboard focus outlines remain explicit on every interactive link and theme button (`outline: 2px solid` stark ink, `outline-offset: 2px`) via `:focus-visible`.

### Motion and accessibility
* No entrance animations, parallax, scroll-jacking, or layout transitions.
* Links use a single explicit color transition (`transition: color 150ms ease-out`, never `transition: all`).
* Theme switches animate `background-color` and `color` on `body` (`transition: background-color 300ms ease-out, color 300ms ease-out`).
* Only the `1s` block cursor blink runs on idle.
* `@media (prefers-reduced-motion: reduce)` stops the cursor blink and disables the `150ms` link and `300ms` theme color transitions.

## Do's and don'ts

* Do support `light`, `dark`, and `system` modes via CSS custom properties (`:root` and `:root.dark`) with a pre-paint inline script to prevent theme flash.
* Do keep both themes completely flat with zero drop shadows, zero cards, and zero gradients.
* Do split typography cleanly: `Geist Mono` for identity, lowercase headings, nav, dates, dash prefixes, and code; `Inter` for readable prose and article titles.
* Do keep every text color at or above `4.5:1` contrast against its background in both modes (`#888888` minimum muted in dark, `#666666` minimum muted in light).
* Do implement the blinking block cursor in pure CSS and disable it under `prefers-reduced-motion`.
* Don't add a JavaScript framework or runtime JS beyond the theme switcher, pre-paint script, and article-only reading script (TOC scrollspy, progress bar, and native `<dialog>` lightbox).
* Don't add sticky navbars, hero banners, rounded card backgrounds, non-interactive pill badges, or `ALL CAPS` eyebrow kickers.
* Don't use `transition: all` or decorative idle animations beyond the block cursor.

## Design system notes for Stitch generation

### Language to use
Describe this interface as "a flat, dual-theme (pure black dark mode and pure white light mode) minimal developer portfolio and technical publication pairing comfortable Inter prose with crisp Geist Mono terminal structure, a blinking block cursor next to the bold monospace name, lowercase section headings, flat two-column date-and-content rows, dash-prefixed compact lists, a balanced footer with a three-state light/dark/system theme switcher, and zero cards, shadows, or gradients."

### Color references
* **Dark mode:** Obsidian Void (`#000000`) canvas, Carbon Surface (`#1a1a1a`) with Graphite Hairline (`#1f1f1f`) for code blocks and active theme button, Pure Stark White (`#ffffff`) for name and hover/focus, Crisp Off-White (`#ededed`) for headings and links, Soft Silver (`#a1a1a1`) for prose, Neutral Slate (`#888888`) for muted monospace metadata.
* **Light mode:** Pure Paper (`#ffffff`) canvas, Soft Fog (`#f5f5f5`) with Cloud Hairline (`#e5e5e5`) for code blocks and active theme button, Absolute Ink (`#000000`) for name and hover/focus, Near Black (`#171717`) for headings and links, Charcoal Prose (`#333333`) for prose, Muted Pewter (`#666666`) for muted monospace metadata.

### Component prompts
* **Homepage prompt:** "Design a flat single-column developer portfolio (max-width 680px, centered, generous vertical padding) supporting both pure-black (#000000) dark mode and pure-white (#ffffff) light mode. At the top, align a circular avatar next to a bold Geist Mono name followed by a solid block cursor █, a short 1-line subtitle in Inter, and a compact lowercase Geist Mono inline nav (writing, projects, links). Below, stack lowercase Geist Mono section headings (about, experience, projects, focus, writing). Experience, projects, and writing use a flat two-column grid (120px Geist Mono date on the left; Inter title, optional 24px monochrome mark, and short description on the right). Focus uses a dash-prefixed compact list (- item). End with a balanced footer row: monochrome GitHub, X, and Email icons with terse rss and llms.txt links on the left, and a compact three-button light/dark/system icon theme switcher on the right (active button gets a subtle rounded background tint). No cards, no shadows, no gradients, no badges."
* **Article page prompt:** "Design a distraction-free technical article page in a centered single column (max-width 680px) on pure black (#000000) dark mode or pure white (#ffffff) light mode with a 2px top reading progress bar. Top has only a lowercase Geist Mono '← back' link. Below is a 24px Inter SemiBold title, a single Geist Mono date and reading-time line, Inter body prose, and a Geist Mono code block on #1a1a1a (dark) or #f5f5f5 (light) with a 1px hairline border and 8px rounded corners. On wide desktop (>= 1160px), float a quiet 216px right-side 'on this page' outline 40px outside the centered column showing percentage read, a 2px progress meter, and heading links with a 2px left active indicator. No navbar, no cover image."
