#!/usr/bin/env bun
/**
 * Validate YAML files in data/ (and YAML frontmatter in content/*.md) using native Bun.YAML.
 * Also validates the Hugo site.Data.profile contract for data/profile.yaml.
 */
import { Glob } from "bun";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";

const outPath = process.argv[2] ?? "";

type CheckResult = {
  file: string;
  kind: "data-yaml" | "frontmatter" | "profile-contract";
  ok: boolean;
  error?: string;
  details?: string;
};

const results: CheckResult[] = [];

function checkProfileContract(data: unknown): CheckResult {
  const issues: string[] = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      file: "data/profile.yaml",
      kind: "profile-contract",
      ok: false,
      error: "Top-level value must be a YAML mapping.",
    };
  }

  const root = data as Record<string, unknown>;
  const profile = root.profile as Record<string, unknown> | undefined;
  if (!profile || typeof profile !== "object") {
    issues.push("Missing required mapping: profile");
  } else {
    for (const key of ["name", "role", "about", "email"]) {
      if (typeof profile[key] !== "string" || !(profile[key] as string).trim()) {
        issues.push(`profile.${key} must be a non-empty string`);
      }
    }
    const links = profile.links as Record<string, unknown> | undefined;
    if (!links || typeof links !== "object") {
      issues.push("Missing required mapping: profile.links");
    } else {
      for (const key of ["github", "x", "email"]) {
        if (typeof links[key] !== "string" || !(links[key] as string).trim()) {
          issues.push(`profile.links.${key} must be a non-empty string`);
        }
      }
    }
  }

  for (const section of ["experience", "projects", "education"] as const) {
    const list = root[section];
    if (!Array.isArray(list) || list.length === 0) {
      issues.push(`${section} must be a non-empty array`);
      continue;
    }
    list.forEach((entry, idx) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        issues.push(`${section}[${idx}] must be a mapping`);
        return;
      }
      const item = entry as Record<string, unknown>;
      if (typeof item.period !== "string" || !item.period.trim()) {
        issues.push(`${section}[${idx}].period must be a string (quote bare years like "2026")`);
      }
    });
  }

  if (issues.length > 0) {
    return {
      file: "data/profile.yaml",
      kind: "profile-contract",
      ok: false,
      error: issues.join("; "),
    };
  }

  return {
    file: "data/profile.yaml",
    kind: "profile-contract",
    ok: true,
    details: `experience=${(root.experience as unknown[]).length}, projects=${(root.projects as unknown[]).length}, education=${(root.education as unknown[]).length}`,
  };
}

// 1. Validate all YAML files in data/
if (existsSync("data")) {
  const dataGlob = new Glob("data/**/*.{yaml,yml}");
  const dataFiles = Array.from(dataGlob.scanSync(".")).sort();
  for (const file of dataFiles) {
    try {
      const raw = await Bun.file(file).text();
      const parsed = Bun.YAML.parse(raw);
      results.push({ file, kind: "data-yaml", ok: true });
      if (file.replaceAll("\\", "/") === "data/profile.yaml") {
        results.push(checkProfileContract(parsed));
      }
    } catch (err) {
      results.push({
        file,
        kind: "data-yaml",
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
} else {
  results.push({
    file: "data/",
    kind: "data-yaml",
    ok: false,
    error: "data/ directory not found",
  });
}

// 2. Validate YAML frontmatter in content/**/*.md if content/ exists
if (existsSync("content")) {
  const mdGlob = new Glob("content/**/*.md");
  const mdFiles = Array.from(mdGlob.scanSync(".")).sort();
  for (const file of mdFiles) {
    const raw = await Bun.file(file).text();
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match) continue; // TOML (+++) or no frontmatter
    try {
      Bun.YAML.parse(match[1]);
      results.push({ file, kind: "frontmatter", ok: true });
    } catch (err) {
      results.push({
        file,
        kind: "frontmatter",
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
}

const failures = results.filter((r) => !r.ok);
const report = {
  ok: failures.length === 0,
  parser: "Bun.YAML",
  bunVersion: Bun.version,
  checked: results.length,
  failed: failures.length,
  results,
};

const json = JSON.stringify(report, null, 2);
if (outPath) {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, json + "\n", "utf8");
}
console.log(json);
process.exit(report.ok ? 0 : 1);
