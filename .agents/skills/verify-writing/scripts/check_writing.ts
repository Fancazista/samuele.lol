#!/usr/bin/env bun
/**
 * Verify the Hugo writing/blog subsystem (empty state or populated posts).
 * Usage:
 *   bun .agents/skills/verify-writing/scripts/check_writing.ts [--with-fixture] [output.json]
 * Env:
 *   HUGO_BIN  Path to hugo binary (defaults to "hugo" on PATH)
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

interface CheckResult {
  name: string;
  ok: boolean;
  details: string;
}

const args = process.argv.slice(2);
const withFixture = args.includes("--with-fixture");
const outputPath = args.find((a) => !a.startsWith("--")) ?? "";
const hugoBin = process.env.HUGO_BIN || "hugo";

const results: CheckResult[] = [];
const record = (name: string, ok: boolean, details: string) => {
  results.push({ name, ok, details });
};

function readText(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

interface PublishedPost {
  slug: string;
  filePath: string;
}

function listPublishedPosts(): PublishedPost[] {
  if (!existsSync("content/writing")) return [];
  const entries = readdirSync("content/writing", { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const posts: PublishedPost[] = [];

  for (const entry of entries) {
    let slug = "";
    let filePath = "";
    if (entry.isFile() && entry.name.endsWith(".md") && entry.name !== "_index.md") {
      slug = entry.name.replace(/\.md$/, "");
      filePath = join("content/writing", entry.name);
    } else if (entry.isDirectory()) {
      const bundleIndex = join("content/writing", entry.name, "index.md");
      if (existsSync(bundleIndex)) {
        slug = entry.name;
        filePath = bundleIndex;
      }
    }
    if (!filePath) continue;
    const raw = readText(filePath);
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) {
      posts.push({ slug, filePath });
      continue;
    }
    try {
      const fm = Bun.YAML.parse(match[1]) as { draft?: boolean };
      if (fm?.draft !== true) posts.push({ slug, filePath });
    } catch {
      posts.push({ slug, filePath });
    }
  }
  return posts;
}

function verifyCommon(dest: string) {
  const writingIndex = join(dest, "writing", "index.html");
  const writingRss = join(dest, "writing", "index.xml");
  const homeHtml = readText(join(dest, "index.html"));
  const archiveHtml = readText(writingIndex);
  const rssXml = readText(writingRss);

  record("exists:writing/index.html", existsSync(writingIndex), `${archiveHtml.length} bytes`);
  record("exists:writing/index.xml", existsSync(writingRss), `${rssXml.length} bytes`);
  record("archive:back-link", archiveHtml.includes("← back"), archiveHtml.includes("← back") ? "found" : "missing");
  record("home:exists", homeHtml.length > 0, `${homeHtml.length} bytes`);

  const archHasSummaryLarge = /<meta name="?twitter:card"? content="?summary_large_image"?/i.test(archiveHtml);
  const archOgMatch = archiveHtml.match(/<meta property="?og:image"? content="?([^" >]+)"?/i);
  const archOgUrl = archOgMatch?.[1] ?? "";
  const archOgFile = archOgUrl ? join(dest, archOgUrl.replace(/^https?:\/\/[^/]+\//, "")) : "";
  const archOgOk = Boolean(archHasSummaryLarge && archOgUrl && existsSync(archOgFile) && readFileSync(archOgFile).length > 0);
  record("archive:og-cover", archOgOk, JSON.stringify({ url: archOgUrl, summaryLarge: archHasSummaryLarge, fileExists: archOgOk }));

  const archLdMatch = archiveHtml.match(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/i);
  if (!archLdMatch) {
    record("archive:jsonld-collection", false, "missing application/ld+json script");
  } else {
    try {
      const ld = JSON.parse(archLdMatch[1]) as Record<string, unknown>;
      const nodes = Array.isArray(ld["@graph"]) ? (ld["@graph"] as Array<Record<string, unknown>>) : [ld];
      const hasCollection = nodes.some((n) => n["@type"] === "CollectionPage");
      const hasItemList = nodes.some((n) => n["@type"] === "ItemList");
      const hasBreadcrumb = nodes.some((n) => n["@type"] === "BreadcrumbList");
      record(
        "archive:jsonld-collection",
        hasCollection && hasItemList && hasBreadcrumb,
        JSON.stringify({ collection: hasCollection, itemList: hasItemList, breadcrumb: hasBreadcrumb })
      );
    } catch (err) {
      record("archive:jsonld-collection", false, String(err));
    }
  }
}

function verifyEmptyState(dest: string) {
  const homeHtml = readText(join(dest, "index.html"));
  const archiveHtml = readText(join(dest, "writing", "index.html"));
  const llmsTxt = readText(join(dest, "llms.txt"));

  record(
    "empty:home-hides-writing-nav",
    !homeHtml.includes('href="/writing/">writing</a>') && !homeHtml.includes("href=/writing/>writing</a>"),
    "writing nav hidden when 0 published posts"
  );
  record("empty:home-hides-writing-section", !homeHtml.includes('id="writing"') && !homeHtml.includes("id=writing"), "writing section hidden");
  record("empty:archive-shows-empty-state", archiveHtml.includes("No posts published yet."), "empty-state notice rendered");
  record("empty:llms-omits-writing", !llmsTxt.includes("## Writing"), "llms.txt omits Writing heading");
}

function verifyPost(dest: string, slug: string, expectedTitle: string) {
  const homeHtml = readText(join(dest, "index.html"));
  const archiveHtml = readText(join(dest, "writing", "index.html"));
  const articlePath = join(dest, "writing", slug, "index.html");
  const mdPath = join(dest, "writing", slug, "index.md");
  const articleHtml = readText(articlePath);
  const mdText = readText(mdPath);
  const writingRss = readText(join(dest, "writing", "index.xml"));
  const rootRss = readText(join(dest, "index.xml"));
  const llmsTxt = readText(join(dest, "llms.txt"));

  record("post:home-nav-link", homeHtml.includes(`/writing/`) && homeHtml.includes(">writing</a>"), "writing nav link visible");
  record("post:home-all-posts-link", homeHtml.includes("all posts →"), "all posts → link visible");
  record("post:archive-lists-entry", archiveHtml.includes(expectedTitle) && archiveHtml.includes(`/writing/${slug}/`), expectedTitle);
  record("post:article-html-exists", existsSync(articlePath), `${articleHtml.length} bytes`);
  record("post:article-md-exists", existsSync(mdPath), `${mdText.length} bytes`);
  record("post:article-md-content", mdText.startsWith(`# ${expectedTitle}`), "Markdown starts with # title");
  record("post:article-back-link", articleHtml.includes("← back"), "back link rendered");
  record(
    "post:og-type-article",
    /<meta property="?og:type"? content="?article"?/i.test(articleHtml),
    "og:type=article present"
  );
  record(
    "post:alternate-markdown-link",
    /type="?text\/markdown"?/i.test(articleHtml),
    "alternate text/markdown link present"
  );
  record("post:chroma-classes", articleHtml.includes("chroma"), "Chroma classes emitted at build time");
  record("post:writing-rss-contains-url", writingRss.includes(`/writing/${slug}/`), "present in writing/index.xml");
  record("post:root-rss-contains-url", rootRss.includes(`/writing/${slug}/`), "present in index.xml");
  record("post:llms-lists-entry", llmsTxt.includes("## Writing") && llmsTxt.includes(expectedTitle), "listed in llms.txt");

  const ldMatch = articleHtml.match(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/i);
  if (!ldMatch) {
    record("post:jsonld-tech-article", false, "missing application/ld+json script");
  } else {
    try {
      const ld = JSON.parse(ldMatch[1]) as Record<string, unknown>;
      const nodes = Array.isArray(ld["@graph"]) ? (ld["@graph"] as Array<Record<string, unknown>>) : [ld];
      const article = nodes.find((n) => n["@type"] === "TechArticle");
      const breadcrumb = nodes.find((n) => n["@type"] === "BreadcrumbList");
      const img = article?.["image"] as Record<string, unknown> | undefined;
      const valid = Boolean(
        article &&
          article["headline"] === expectedTitle &&
          typeof article["datePublished"] === "string" &&
          typeof article["url"] === "string" &&
          article["inLanguage"] === "en" &&
          typeof article["wordCount"] === "number" &&
          typeof article["timeRequired"] === "string" &&
          img &&
          img["@type"] === "ImageObject" &&
          img["width"] === 1200 &&
          img["height"] === 630 &&
          breadcrumb
      );
      record(
        "post:jsonld-tech-article",
        valid,
        JSON.stringify({
          type: article?.["@type"],
          headline: article?.["headline"],
          hasImage: Boolean(img?.["url"]),
          hasBreadcrumb: Boolean(breadcrumb),
          hasAboutRepo: Boolean((article?.["about"] as Record<string, unknown> | undefined)?.["codeRepository"]),
        })
      );
    } catch (err) {
      record("post:jsonld-tech-article", false, String(err));
    }
  }

  const postHasSummaryLarge = /<meta name="?twitter:card"? content="?summary_large_image"?/i.test(articleHtml);
  const postOgMatch = articleHtml.match(/<meta property="?og:image"? content="?([^" >]+)"?/i);
  const postOgUrl = postOgMatch?.[1] ?? "";
  const postOgFile = postOgUrl ? join(dest, postOgUrl.replace(/^https?:\/\/[^/]+\//, "")) : "";
  const postOgOk = Boolean(postHasSummaryLarge && postOgUrl && existsSync(postOgFile) && readFileSync(postOgFile).length > 0);
  record("post:og-cover", postOgOk, JSON.stringify({ url: postOgUrl, summaryLarge: postHasSummaryLarge, fileExists: postOgOk }));
  record("post:article-tag-meta", /<meta property="?article:tag"? content="?[^">]+"?/i.test(articleHtml), "article:tag meta present");
}

let tempDir = "";
let fixturePath = "";

try {
  if (withFixture) {
    const slug = `verify-fixture-${Date.now()}`;
    const title = "Verification Fixture Article";
    fixturePath = join("content", "writing", `${slug}.md`);
    tempDir = mkdtempSync(join(tmpdir(), "portfolio-verify-writing-"));

    const fixtureContent = `---
title: ${title}
date: 2026-12-19
description: Temporary fixture for verify-writing end-to-end checks.
tags:
  - hugo
  - verification
draft: false
---

Inline \`code\` and [link](https://example.com/).

\`\`\`go
package main

func main() {
  println("ok")
}
\`\`\`
`;
    writeFileSync(fixturePath, fixtureContent, "utf8");

    const build = Bun.spawnSync([hugoBin, "--gc", "--minify", "--cleanDestinationDir", "--destination", tempDir], {
      stdout: "pipe",
      stderr: "pipe",
    });
    const ok = build.exitCode === 0;
    record(
      "fixture:hugo-build",
      ok,
      ok ? `built into ${tempDir}` : build.stderr.toString("utf8").trim() || `exit ${build.exitCode}`
    );

    if (ok) {
      verifyCommon(tempDir);
      verifyPost(tempDir, slug, title);
    }
  } else {
    const dest = "public";
    verifyCommon(dest);
    const published = listPublishedPosts();
    if (published.length === 0) {
      verifyEmptyState(dest);
    } else {
      const first = published[0];
      const raw = readText(first.filePath);
      const titleMatch = raw.match(/^title:\s*(.+)$/m);
      const title = titleMatch ? titleMatch[1].trim().replace(/^["']|["']$/g, "") : first.slug;
      verifyPost(dest, first.slug, title);
    }
  }
} finally {
  if (fixturePath && existsSync(fixturePath)) {
    rmSync(fixturePath, { force: true });
  }
  if (tempDir && existsSync(tempDir)) {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

const failed = results.filter((r) => !r.ok).length;
const report = {
  ok: failed === 0,
  mode: withFixture ? "fixture" : "current",
  checked: results.length,
  failed,
  results,
};

const json = JSON.stringify(report, null, 2) + "\n";
if (outputPath) {
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, json, "utf8");
}
console.log(json.trimEnd());
process.exit(failed === 0 ? 0 : 1);
