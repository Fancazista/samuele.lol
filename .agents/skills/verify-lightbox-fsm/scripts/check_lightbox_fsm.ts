#!/usr/bin/env bun
type EventName =
  | "open"
  | "zoomIn"
  | "zoomOut"
  | "reset"
  | "pan"
  | "swipeDown"
  | "pointerDown"
  | "pointerUp"
  | "pointerCancel"
  | "outsideClick"
  | "cancel"
  | "finishClose";

interface State {
  open: boolean;
  closing: boolean;
  hasSrc: boolean;
  scale: 1 | 2 | 4;
  panNonZero: boolean;
  dismissPastThreshold: boolean;
  pointers: 0 | 1 | 2;
  interacting: boolean;
}

interface BugFlags {
  clearSrcOnClosing?: boolean;
  keepPanAtScaleOne?: boolean;
  ignoreOutsideClick?: boolean;
  stuckInteractingOnCancel?: boolean;
}

const INIT: State = {
  open: false,
  closing: false,
  hasSrc: false,
  scale: 1,
  panNonZero: false,
  dismissPastThreshold: false,
  pointers: 0,
  interacting: false,
};

const EVENTS: EventName[] = [
  "open",
  "zoomIn",
  "zoomOut",
  "reset",
  "pan",
  "swipeDown",
  "pointerDown",
  "pointerUp",
  "pointerCancel",
  "outsideClick",
  "cancel",
  "finishClose",
];

function keyOf(s: State): string {
  return [
    s.open ? 1 : 0,
    s.closing ? 1 : 0,
    s.hasSrc ? 1 : 0,
    s.scale,
    s.panNonZero ? 1 : 0,
    s.dismissPastThreshold ? 1 : 0,
    s.pointers,
    s.interacting ? 1 : 0,
  ].join("|");
}

function step(s: State, ev: EventName, bugs: BugFlags = {}): State {
  const next: State = { ...s };

  switch (ev) {
    case "open":
      if (s.open) return next;
      return { ...INIT, open: true, hasSrc: true };

    case "zoomIn":
      if (!s.open || s.closing) return next;
      next.scale = s.scale === 1 ? 2 : 4;
      next.dismissPastThreshold = false;
      break;

    case "zoomOut":
      if (!s.open || s.closing) return next;
      next.scale = s.scale === 4 ? 2 : 1;
      if (next.scale === 1 && !bugs.keepPanAtScaleOne) {
        next.panNonZero = false;
      }
      break;

    case "reset":
      if (!s.open || s.closing) return next;
      next.scale = 1;
      next.panNonZero = bugs.keepPanAtScaleOne ? s.panNonZero : false;
      next.dismissPastThreshold = false;
      next.pointers = 0;
      next.interacting = false;
      break;

    case "pan":
      if (!s.open || s.closing || s.pointers !== 1 || s.scale === 1) return next;
      next.panNonZero = true;
      break;

    case "swipeDown":
      if (!s.open || s.closing || s.pointers !== 1 || s.scale !== 1) return next;
      next.dismissPastThreshold = true;
      break;

    case "pointerDown":
      if (!s.open || s.closing) return next;
      next.pointers = Math.min(2, s.pointers + 1) as 0 | 1 | 2;
      next.interacting = true;
      break;

    case "pointerUp":
      if (!s.open || s.pointers === 0) return next;
      if (s.pointers === 1 && s.scale === 1 && s.dismissPastThreshold) {
        next.pointers = 0;
        next.interacting = false;
        next.closing = true;
        next.dismissPastThreshold = false;
        if (bugs.clearSrcOnClosing) next.hasSrc = false;
        return next;
      }
      next.pointers = Math.max(0, s.pointers - 1) as 0 | 1 | 2;
      if (next.pointers === 0) {
        next.interacting = false;
        next.dismissPastThreshold = false;
      }
      break;

    case "pointerCancel":
      if (!s.open || s.pointers === 0) return next;
      next.pointers = Math.max(0, s.pointers - 1) as 0 | 1 | 2;
      if (next.pointers === 0 && !bugs.stuckInteractingOnCancel) {
        next.interacting = false;
        next.dismissPastThreshold = false;
      }
      break;

    case "outsideClick":
      if (!s.open || s.closing) return next;
      if (!bugs.ignoreOutsideClick) {
        next.closing = true;
        if (bugs.clearSrcOnClosing) next.hasSrc = false;
      }
      break;

    case "cancel":
      if (!s.open || s.closing) return next;
      next.closing = true;
      if (bugs.clearSrcOnClosing) next.hasSrc = false;
      break;

    case "finishClose":
      if (!s.open || !s.closing) return next;
      return { ...INIT };
  }

  return next;
}

function checkInvariants(s: State): string[] {
  const errs: string[] = [];
  if (s.scale < 1 || s.scale > 4) errs.push("ZoomInBounds");
  if (s.scale === 1 && s.panNonZero) errs.push("ScaleOneHasZeroPan");
  if (!s.open && (s.closing || s.hasSrc || s.interacting || s.pointers !== 0 || s.scale !== 1 || s.dismissPastThreshold)) {
    errs.push("ClosedHasZeroState");
  }
  if (s.closing && (!s.open || !s.hasSrc)) errs.push("ClosingNeverClearsSrcEarly");
  if (s.pointers === 0 && s.interacting) errs.push("NoStuckInteracting");
  return errs;
}

function verifyModel(bugs: BugFlags = {}) {
  const seen = new Set<string>([keyOf(INIT)]);
  const queue: Array<{ state: State; trace: string[] }> = [{ state: INIT, trace: ["INIT"] }];
  const violations: Array<{ invariant: string; trace: string[]; state: State }> = [];

  while (queue.length > 0 && violations.length === 0) {
    const { state, trace } = queue.shift()!;

    for (const inv of checkInvariants(state)) {
      violations.push({ invariant: inv, trace, state });
    }

    if (state.open && !state.closing) {
      const afterOutside = step(state, "outsideClick", bugs);
      if (!afterOutside.closing) {
        violations.push({ invariant: "OutsideClickAlwaysCloses", trace: [...trace, "outsideClick"], state: afterOutside });
      }
      const afterCancel = step(state, "cancel", bugs);
      if (!afterCancel.closing) {
        violations.push({ invariant: "CancelAlwaysFinishesClosed", trace: [...trace, "cancel"], state: afterCancel });
      } else {
        const afterFinish = step(afterCancel, "finishClose", bugs);
        if (afterFinish.open || afterFinish.closing || afterFinish.hasSrc) {
          violations.push({
            invariant: "CancelAlwaysFinishesClosed",
            trace: [...trace, "cancel", "finishClose"],
            state: afterFinish,
          });
        }
      }
    }

    if (violations.length > 0) break;

    for (const ev of EVENTS) {
      const next = step(state, ev, bugs);
      const k = keyOf(next);
      if (!seen.has(k)) {
        seen.add(k);
        queue.push({ state: next, trace: [...trace, ev] });
      }
    }
  }

  return { ok: violations.length === 0, statesExplored: seen.size, violations };
}

const selfTest = process.argv.includes("--self-test");

if (selfTest) {
  const mutants: Array<{ name: string; bugs: BugFlags; expected: string }> = [
    { name: "clearSrcOnClosing", bugs: { clearSrcOnClosing: true }, expected: "ClosingNeverClearsSrcEarly" },
    { name: "keepPanAtScaleOne", bugs: { keepPanAtScaleOne: true }, expected: "ScaleOneHasZeroPan" },
    { name: "ignoreOutsideClick", bugs: { ignoreOutsideClick: true }, expected: "OutsideClickAlwaysCloses" },
    { name: "stuckInteractingOnCancel", bugs: { stuckInteractingOnCancel: true }, expected: "NoStuckInteracting" },
  ];
  const results = mutants.map((m) => {
    const res = verifyModel(m.bugs);
    const caught = !res.ok && res.violations.some((v) => v.invariant === m.expected);
    return { name: m.name, expected: m.expected, caught, actual: res.violations.map((v) => v.invariant) };
  });
  const ok = results.every((r) => r.caught);
  console.log(JSON.stringify({ ok, mode: "self-test", mutants: results }, null, 2));
  process.exit(ok ? 0 : 1);
}

const report = verifyModel();
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
