---
name: verify-lightbox-fsm
description: Exhaustively model-check the article image lightbox state machine in assets/js/article.js (zoom bounds, pan reset, swipe-down dismiss, pointer cancel recovery, click-outside dismiss, and safe exit transition before clearing img.src). Use whenever editing initLightbox in assets/js/article.js or dialog.lightbox styles in assets/css/main.css.
---

# Verify lightbox state machine

Exhaustively explores every reachable state and event interleaving of the lightbox state machine in `assets/js/article.js` (`initLightbox`).

## Covered code

- File: `assets/js/article.js` (`initLightbox`: `clampPan`, `render`, `zoomAround`, `resetView`, `closeLightbox`, `openLightbox`, `cancel`, `click`, `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `close`).
- Companion styles: `assets/css/main.css` (`dialog.lightbox`, `[data-closing]`, `.lightbox-bar`, `.lightbox-stage`, `.lightbox-img`).
- Last synced commit: `a82c12e`

Move the sync commit forward only after confirming that `check_lightbox_fsm.ts` matches `initLightbox` at the new commit.

## Why this tool

A zero-dependency Bun BFS state-space explorer matches this repo's Bun-first toolchain, runs in under 100 ms with zero JVM or external installs, and checks every event ordering across the finite state model.

## Invariants

1. **ZoomInBounds:** Zoom scale always stays between `1` and `4`.
2. **ScaleOneHasZeroPan:** When zoom scale is `1`, pan offsets are `0`.
3. **ClosedHasZeroState:** Once closed, the image `src` is cleared, `closing` and `interacting` are false, active pointer count is `0`, `scale` is `1`, and `dismissY` is `0`.
4. **ClosingNeverClearsSrcEarly:** While the exit transition is running (`closing === true`), the dialog remains open and keeps `img.src` set so the image never flashes blank mid-fade.
5. **NoStuckInteracting:** When active pointer count drops to `0`, `interacting` is false.
6. **OutsideClickAlwaysCloses:** Clicking outside the image and buttons while open always enters the closing state.
7. **CancelAlwaysFinishesClosed:** Pressing `Escape` while open always enters `closing`, and finishing the exit animation always reaches the clean closed state.

## Run

Check the current model:

```sh
bun .agents/skills/verify-lightbox-fsm/scripts/check_lightbox_fsm.ts
```

Prove the checker catches broken variants (self-test):

```sh
bun .agents/skills/verify-lightbox-fsm/scripts/check_lightbox_fsm.ts --self-test
```

Pass condition: exit `0`, `"ok": true`, `"violations": []`. On failure, read the printed `trace` from `INIT` to the failing step in plain event names.

## Scope and limitations

- Models discrete control state (`open`, `closing`, `hasSrc`, `scale` quantized to `1`/`2`/`4`, `panNonZero`, `dismissPastThreshold`, `pointers` `0`/`1`/`2`, `interacting`) across all sequences of user events (`open`, `zoomIn`, `zoomOut`, `reset`, `pan`, `swipeDown`, `pointerDown`, `pointerUp`, `pointerCancel`, `outsideClick`, `cancel`, `finishClose`).
- Does not verify pixel coordinates, CSS animation timing curves, or real touch-screen digitizer quirks. Pair with `.agents/skills/verify-local/` for visual and browser checks.

## When to update

- If `initLightbox` adds a new state flag or event handler, update `transition()` in `scripts/check_lightbox_fsm.ts` first, confirm `--self-test` still fails on broken variants, verify the real model passes, and update the sync commit above.
- If a change causes a real invariant violation, report the counterexample trace and fix `assets/js/article.js` rather than weakening the invariant.
