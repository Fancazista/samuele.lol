#!/usr/bin/env bun
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

interface CheckResult {
  name: string;
  ok: boolean;
  details: string;
}

const outPath = process.argv[2] ?? "";
const results: CheckResult[] = [];
const record = (name: string, ok: boolean, details: string) => {
  results.push({ name, ok, details });
};

function runVersion(cmd: string, args: string[]): { ok: boolean; out: string } {
  try {
    const res = Bun.spawnSync([cmd, ...args], { stdout: "pipe", stderr: "pipe" });
    return { ok: res.exitCode === 0, out: (res.stdout.toString("utf8") || res.stderr.toString("utf8")).trim().split("\n")[0] };
  } catch (err) {
    return { ok: false, out: String(err) };
  }
}

const hugoBin = process.env.HUGO_BIN || "hugo";
const hugo = runVersion(hugoBin, ["version"]);
record("tool:hugo", hugo.ok, hugo.out);

const bunVer = runVersion("bun", ["--version"]);
record("tool:bun", bunVer.ok, bunVer.out);

const py = runVersion("python", ["--version"]).ok ? runVersion("python", ["--version"]) : runVersion("python3", ["--version"]);
record("tool:python", py.ok, py.out);

const homeHtml = existsSync("public/index.html") ? readFileSync("public/index.html", "utf8") : "";
record("build:public/index.html", homeHtml.length > 0, `${homeHtml.length} bytes`);

const homeScripts = [...homeHtml.matchAll(/<script[^>]*\bsrc="?([^"\s>]+)"?/gi)].map((m) => m[1]);
const homeOnlyThemeJs = homeScripts.length === 1 && homeScripts[0].includes("theme");
record("perf:home-only-theme-js", homeOnlyThemeJs, JSON.stringify(homeScripts));

const articleHtmlPath = "public/writing/pstack-antigravity/index.html";
if (existsSync(articleHtmlPath)) {
  const articleHtml = readFileSync(articleHtmlPath, "utf8");
  const hasArticleJs = /article\.min\.[a-f0-9]+\.js/.test(articleHtml);
  const hasDialog = /<dialog[^>]*id="?lightbox"?[^>]*closedby="?any"?/i.test(articleHtml);
  const noEscText = !articleHtml.includes("close [esc]");
  const noRemainingText = !articleHtml.includes("data-toc-remaining");
  record("article:loads-article-js", hasArticleJs, hasArticleJs ? "found" : "missing");
  record("article:dialog-closedby-any", hasDialog, hasDialog ? "found" : "missing");
  record("article:no-esc-label", noEscText, noEscText ? "clean" : "stale close [esc] found");
  record("article:no-remaining-readout", noRemainingText, noRemainingText ? "clean" : "stale data-toc-remaining found");
}

const jsDir = "assets/js";
const jsFiles = existsSync(jsDir) ? readdirSync(jsDir).filter((f) => f.endsWith(".js")) : [];
const unsafeSinks: string[] = [];
for (const file of jsFiles) {
  const text = readFileSync(join(jsDir, file), "utf8");
  if (/\b(innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/.test(text)) {
    unsafeSinks.push(file);
  }
}
record("security:trusted-types-no-html-sinks", unsafeSinks.length === 0, unsafeSinks.length === 0 ? `${jsFiles.length} js files clean` : unsafeSinks.join(", "));

const headers = existsSync("static/_headers") ? readFileSync("static/_headers", "utf8") : "";
record("security:csp-trusted-types", headers.includes("require-trusted-types-for 'script'"), headers.includes("require-trusted-types-for 'script'") ? "present" : "missing");

const failed = results.filter((r) => !r.ok).length;
const report = { ok: failed === 0, checked: results.length, failed, results };
const json = JSON.stringify(report, null, 2) + "\n";

if (outPath) {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, json, "utf8");
}

console.log(json.trimEnd());
process.exit(failed === 0 ? 0 : 1);
