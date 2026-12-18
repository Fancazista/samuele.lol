#!/usr/bin/env python3
"""Verify DESIGN.md contrast ratios and standalone prose rules.

Stdlib only. Prints JSON report and exits non-zero on failure.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

DESIGN_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("DESIGN.md")
OUT_PATH = Path(sys.argv[2]) if len(sys.argv) > 2 else None

PROFILE_PATH = Path("data/profile.yaml")

def load_allowed_urls() -> tuple[str, ...]:
    """Derive allowed external URLs from data/profile.yaml so forks work without editing this script."""
    if PROFILE_PATH.is_file():
        profile_text = PROFILE_PATH.read_text(encoding="utf-8")
        urls = sorted(set(re.findall(r"https?://[^\s)\]>'\"]+", profile_text)))
        if urls:
            return tuple(urls)
    return ()

CONTRAST_PAIRS = [
    ("dark", "primary", "background", 4.5),
    ("dark", "on-surface", "background", 4.5),
    ("dark", "on-surface-variant", "background", 4.5),
    ("dark", "tertiary", "background", 4.5),
    ("dark", "error", "background", 4.5),
    ("dark", "on-surface", "surface-container-high", 4.5),
    ("dark", "on-surface-variant", "surface-container-high", 4.5),
    ("dark", "tertiary", "surface-container-high", 4.5),
    ("light", "light-primary", "light-background", 4.5),
    ("light", "light-on-surface", "light-background", 4.5),
    ("light", "light-secondary", "light-background", 4.5),
    ("light", "light-tertiary", "light-background", 4.5),
    ("light", "light-error", "light-background", 4.5),
    ("light", "light-secondary", "light-surface-container", 4.5),
    ("light", "light-tertiary", "light-surface-container", 4.5),
]


def parse_colors(text: str) -> dict[str, str]:
    match = re.match(r"^---\r?\n(.*?)\r?\n---", text, re.S)
    if not match:
        raise ValueError("Missing YAML frontmatter delimited by ---")
    fm = match.group(1)
    colors: dict[str, str] = {}
    in_colors = False
    for line in fm.splitlines():
        if re.match(r"^colors:\s*$", line):
            in_colors = True
            continue
        if in_colors:
            if line and not line.startswith(" "):
                break
            m = re.match(r"^\s+([a-zA-Z0-9-]+):\s*['\"]?(#[0-9a-fA-F]{3,8})['\"]?\s*$", line)
            if m:
                colors[m.group(1)] = m.group(2).lower()
    return colors


def luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast_ratio(fg: str, bg: str) -> float:
    high, low = sorted((luminance(fg), luminance(bg)), reverse=True)
    return round((high + 0.05) / (low + 0.05), 2)


def main() -> int:
    if not DESIGN_PATH.is_file():
        print(json.dumps({"ok": False, "error": f"File not found: {DESIGN_PATH}"}))
        return 1

    text = DESIGN_PATH.read_text(encoding="utf-8")
    colors = parse_colors(text)

    contrast_results = []
    failures = []
    for mode, fg_key, bg_key, minimum in CONTRAST_PAIRS:
        fg = colors.get(fg_key)
        bg = colors.get(bg_key)
        if not fg or not bg:
            failures.append(f"Missing token for pair {fg_key}/{bg_key}")
            continue
        ratio = contrast_ratio(fg, bg)
        passed = ratio >= minimum
        contrast_results.append(
            {"mode": mode, "fg": fg_key, "bg": bg_key, "fgHex": fg, "bgHex": bg, "ratio": ratio, "min": minimum, "pass": passed}
        )
        if not passed:
            failures.append(f"{mode} {fg_key} ({fg}) on {bg_key} ({bg}) = {ratio}:1 < {minimum}:1")

    allowed_urls = load_allowed_urls()
    urls = sorted(set(re.findall(r"https?://[^\s)\]>'\"]+", text)))
    external_urls = [u for u in urls if not any(u.startswith(a) for a in allowed_urls)]
    if external_urls:
        failures.append(f"Unexpected external URLs in DESIGN.md: {external_urls}")

    report = {
        "ok": len(failures) == 0,
        "file": str(DESIGN_PATH),
        "colorCount": len(colors),
        "contrastChecks": contrast_results,
        "externalUrls": external_urls,
        "failures": failures,
    }
    output = json.dumps(report, indent=2)
    if OUT_PATH:
        OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        OUT_PATH.write_text(output + "\n", encoding="utf-8")
    print(output)
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
