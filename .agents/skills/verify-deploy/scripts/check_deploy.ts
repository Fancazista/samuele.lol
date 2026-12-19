#!/usr/bin/env bun
/**
 * Post-deploy live HTTP validator for samuele.lol (or any fork via DEPLOY_URL).
 * Usage:
 *   bun .agents/skills/verify-deploy/scripts/check_deploy.ts [output.json]
 * Env:
 *   DEPLOY_URL  Origin to check (defaults to "https://samuele.lol")
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

interface CheckResult {
  name: string;
  ok: boolean;
  details: string;
}

const baseUrl = (process.env.DEPLOY_URL || "https://samuele.lol").replace(/\/+$/, "");
const outputPath = process.argv[2] ?? "";
const results: CheckResult[] = [];
const record = (name: string, ok: boolean, details: string) => {
  results.push({ name, ok, details });
};

function parsePngDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  // PNG signature (8 bytes) + IHDR length/type (8 bytes) + width (4) + height (4)
  if (bytes.length < 24) return null;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== sig[i]) return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16, false), height: view.getUint32(20, false) };
}

function listPublishedSlugs(writingDir = "content/writing"): string[] {
  if (!existsSync(writingDir)) return [];
  const entries = readdirSync(writingDir, { withFileTypes: true });
  const candidates: Array<{ slug: string; filePath: string }> = [];
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith(".md") && entry.name !== "_index.md") {
      candidates.push({ slug: entry.name.replace(/\.md$/, ""), filePath: join(writingDir, entry.name) });
    } else if (entry.isDirectory()) {
      const bundleIndex = join(writingDir, entry.name, "index.md");
      if (existsSync(bundleIndex)) {
        candidates.push({ slug: entry.name, filePath: bundleIndex });
      }
    }
  }
  return candidates
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .filter(({ filePath }) => {
      const raw = readFileSync(filePath, "utf8");
      const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!m) return true;
      try {
        return (Bun.YAML.parse(m[1]) as { draft?: boolean })?.draft !== true;
      } catch {
        return true;
      }
    })
    .map((c) => c.slug);
}

if (process.argv.includes("--self-test")) {
  const root = mkdtempSync(join(tmpdir(), "verify-deploy-selftest-"));
  try {
    writeFileSync(join(root, "_index.md"), "---\ntitle: Writing\n---\n");
    writeFileSync(join(root, "flat-pub.md"), "---\ntitle: Flat\ndraft: false\n---\n");
    writeFileSync(join(root, "flat-draft.md"), "---\ntitle: Draft\ndraft: true\n---\n");
    mkdirSync(join(root, "bundle-pub"));
    writeFileSync(join(root, "bundle-pub", "index.md"), "---\ntitle: Bundle\ndraft: false\n---\n");
    mkdirSync(join(root, "bundle-draft"));
    writeFileSync(join(root, "bundle-draft", "index.md"), "---\ntitle: Bundle Draft\ndraft: true\n---\n");
    mkdirSync(join(root, "empty-dir"));
    const got = listPublishedSlugs(root);
    const want = ["bundle-pub", "flat-pub"];
    const ok = JSON.stringify(got) === JSON.stringify(want);
    console.log(JSON.stringify({ ok, got, want }));
    process.exit(ok ? 0 : 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function parseJsonLdNodes(html: string): Array<Record<string, unknown>> {
  const nodes: Array<Record<string, unknown>> = [];
  for (const m of html.matchAll(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/gi)) {
    const ld = JSON.parse(m[1]) as Record<string, unknown>;
    if (Array.isArray(ld["@graph"])) {
      nodes.push(...(ld["@graph"] as Array<Record<string, unknown>>));
    } else {
      nodes.push(ld);
    }
  }
  return nodes;
}

async function fetchText(path: string) {
  const res = await fetch(`${baseUrl}${path}`, { redirect: "follow" });
  const text = await res.text();
  return { res, text };
}

async function verifyOgCover(label: string, html: string) {
  const hasLarge = /<meta name="?twitter:card"? content="?summary_large_image"?/i.test(html);
  const imgMatch = html.match(/<meta property="?og:image"? content="?([^" >]+)"?/i);
  const imgUrl = imgMatch?.[1] ?? "";
  if (!imgUrl) {
    record(`og:${label}`, false, "missing og:image meta tag");
    return;
  }
  const fetchUrl = (() => {
    try {
      const parsed = new URL(imgUrl);
      const base = new URL(baseUrl);
      if (parsed.origin !== base.origin) {
        return `${base.origin}${parsed.pathname}${parsed.search}`;
      }
    } catch {
    }
    return imgUrl;
  })();
  const res = await fetch(fetchUrl, { redirect: "follow" });
  const buf = new Uint8Array(await res.arrayBuffer());
  const dims = parsePngDimensions(buf);
  const ok = res.status === 200 && hasLarge && buf.length > 0 && dims?.width === 1200 && dims?.height === 630;
  record(
    `og:${label}`,
    ok,
    JSON.stringify({ url: imgUrl, status: res.status, bytes: buf.length, summaryLarge: hasLarge, dims })
  );
}

const coreRoutes = ["/", "/writing/", "/llms.txt", "/robots.txt", "/sitemap.xml", "/index.xml", "/writing/index.xml"];
const bodyByPath = new Map<string, string>();
for (const path of coreRoutes) {
  const { res, text } = await fetchText(path);
  bodyByPath.set(path, text);
  record(`http:${path}`, res.status === 200 && text.length > 0, `status=${res.status}, bytes=${text.length}`);
  if (path === "/") {
    const xcto = res.headers.get("x-content-type-options") ?? "";
    const rp = res.headers.get("referrer-policy") ?? "";
    const xfo = res.headers.get("x-frame-options") ?? "";
    const pp = res.headers.get("permissions-policy") ?? "";
    const hsts = res.headers.get("strict-transport-security") ?? "";
    const coop = res.headers.get("cross-origin-opener-policy") ?? "";
    const csp = res.headers.get("content-security-policy") ?? "";
    record(
      "headers:security",
      xcto.toLowerCase() === "nosniff" &&
        rp.toLowerCase() === "strict-origin-when-cross-origin" &&
        xfo.toUpperCase() === "DENY" &&
        pp.length > 0 &&
        hsts.toLowerCase().includes("max-age=") &&
        coop.toLowerCase() === "same-origin" &&
        csp.includes("require-trusted-types-for 'script'"),
      JSON.stringify({ xcto, rp, xfo, pp, hsts, coop, csp })
    );
  }
}

const homeHtml = bodyByPath.get("/") ?? "";
const avatarMatch = homeHtml.match(/<img[^>]+src="?(\/images\/[^" >]+\.webp)"?/i);
const cacheChecks: Array<{ path: string; expect: string }> = [
  { path: "/fonts/inter-latin.woff2", expect: "max-age=31536000, immutable" },
  ...(avatarMatch?.[1] ? [{ path: avatarMatch[1], expect: "max-age=31536000, immutable" }] : []),
  { path: "/og/home.png", expect: "max-age=86400, stale-while-revalidate=604800" },
  { path: "/favicon.ico", expect: "max-age=86400, stale-while-revalidate=604800" },
  { path: "/site.webmanifest", expect: "max-age=86400, stale-while-revalidate=604800" },
];
for (const { path, expect } of cacheChecks) {
  const res = await fetch(`${baseUrl}${path}`, { method: "HEAD", redirect: "follow" });
  const cc = res.headers.get("cache-control") ?? "";
  record(`headers:cache:${path}`, res.status === 200 && cc.toLowerCase().includes(expect), `status=${res.status}, cache-control=${cc}`);
}

await verifyOgCover("home", homeHtml);
try {
  const nodes = parseJsonLdNodes(homeHtml);
  const types = new Set(nodes.map((n) => n["@type"]));
  const hasDeprecated = types.has("HowTo") || types.has("FAQPage");
  const ok =
    !hasDeprecated &&
    types.has("ProfilePage") &&
    types.has("Person") &&
    types.has("WebSite") &&
    types.has("SoftwareSourceCode");
  record("jsonld:home", ok, JSON.stringify({ types: [...types], hasDeprecated }));
} catch (err) {
  record("jsonld:home", false, String(err));
}

const archiveHtml = bodyByPath.get("/writing/") ?? "";
await verifyOgCover("writing", archiveHtml);
try {
  const nodes = parseJsonLdNodes(archiveHtml);
  const types = new Set(nodes.map((n) => n["@type"]));
  const hasDeprecated = types.has("HowTo") || types.has("FAQPage");
  const ok = !hasDeprecated && types.has("CollectionPage") && types.has("ItemList") && types.has("BreadcrumbList");
  record("jsonld:writing", ok, JSON.stringify({ types: [...types], hasDeprecated }));
} catch (err) {
  record("jsonld:writing", false, String(err));
}

for (const slug of listPublishedSlugs()) {
  const route = `/writing/${slug}/`;
  const { res, text: html } = await fetchText(route);
  record(`http:${route}`, res.status === 200 && html.length > 0, `status=${res.status}, bytes=${html.length}`);
  await verifyOgCover(slug, html);
  const hasTag = /<meta property="?article:tag"? content="?[^">]+"?/i.test(html);
  record(`meta:article-tag:${slug}`, hasTag, hasTag ? "present" : "missing");
  try {
    const nodes = parseJsonLdNodes(html);
    const article = nodes.find((n) => n["@type"] === "TechArticle");
    const hasBreadcrumb = nodes.some((n) => n["@type"] === "BreadcrumbList");
    const hasDeprecated = nodes.some((n) => n["@type"] === "HowTo" || n["@type"] === "FAQPage");
    const img = article?.["image"] as Record<string, unknown> | undefined;
    const ok = Boolean(
      !hasDeprecated &&
        article &&
        article["inLanguage"] === "en" &&
        typeof article["wordCount"] === "number" &&
        typeof article["timeRequired"] === "string" &&
        img?.["width"] === 1200 &&
        img?.["height"] === 630 &&
        hasBreadcrumb
    );
    record(
      `jsonld:${slug}`,
      ok,
      JSON.stringify({
        hasArticle: Boolean(article),
        hasImage: Boolean(img?.["url"]),
        hasBreadcrumb,
        hasAboutRepo: Boolean((article?.["about"] as Record<string, unknown> | undefined)?.["codeRepository"]),
      })
    );
  } catch (err) {
    record(`jsonld:${slug}`, false, String(err));
  }
  const { res: mdRes, text: mdText } = await fetchText(`${route}index.md`);
  record(`http:${route}index.md`, mdRes.status === 200 && mdText.startsWith("# "), `status=${mdRes.status}, bytes=${mdText.length}`);
}

const { res: notFoundRes, text: notFoundHtml } = await fetchText("/this-page-should-not-exist-404-check/");
const notFoundOk = notFoundRes.status === 404 && /name="?robots"? content="?noindex"?/i.test(notFoundHtml);
record("http:404-noindex", notFoundOk, `status=${notFoundRes.status}`);

const failed = results.filter((r) => !r.ok).length;
const report = { ok: failed === 0, baseUrl, checked: results.length, failed, results };
const json = JSON.stringify(report, null, 2) + "\n";
if (outputPath) {
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, json, "utf8");
}
console.log(json.trimEnd());
process.exit(failed === 0 ? 0 : 1);
