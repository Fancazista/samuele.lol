import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface CheckResult {
  name: string;
  ok: boolean;
  details: string;
}

const results: CheckResult[] = [];
const record = (name: string, ok: boolean, details: string) => {
  results.push({ name, ok, details });
};

const requiredFiles = [
  "public/index.html",
  "public/404.html",
  "public/writing/index.html",
  "public/writing/index.xml",
  "public/fonts/inter-latin.woff2",
  "public/fonts/geist-mono-latin.woff2",
  "public/sitemap.xml",
  "public/robots.txt",
  "public/index.xml",
  "public/llms.txt",
  "public/_headers",
];

for (const file of requiredFiles) {
  const ok = existsSync(file);
  record(`exists:${file}`, ok, ok ? `${readFileSync(file, "utf8").length} bytes` : "missing");
}

const listDir = (dir: string) => (existsSync(dir) ? readdirSync(dir) : []);
const cssFiles = listDir("public/css").filter((f) => /^main\.min\..+\.css$/.test(f));
record("single-css-asset", cssFiles.length === 1, cssFiles.join(", ") || "none");

const jsFiles = listDir("public/js").filter((f) => /^theme\.min\..+\.js$/.test(f));
record("single-js-asset", jsFiles.length === 1, jsFiles.join(", ") || "none");

const profileRaw = readFileSync("data/profile.yaml", "utf8");
const data = Bun.YAML.parse(profileRaw) as {
  profile: { name: string; role: string; email: string; location: string };
  experience: Array<{ company: string }>;
  projects: Array<{ name: string; stats?: string[] }>;
};

const html = existsSync("public/index.html") ? readFileSync("public/index.html", "utf8") : "";

// JSON-LD check (Person + WebSite)
const ldMatches = [...html.matchAll(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/gi)];
if (ldMatches.length === 0) {
  record("jsonld-person", false, "missing application/ld+json script");
  record("jsonld-website", false, "missing application/ld+json script");
} else {
  let personOk = false;
  let personDetails = "missing Person JSON-LD";
  let websiteOk = false;
  let websiteDetails = "missing WebSite JSON-LD";
  for (const m of ldMatches) {
    try {
      const ld = JSON.parse(m[1]) as Record<string, unknown>;
      if (ld["@type"] === "Person") {
        personOk = ld["name"] === data.profile.name && ld["jobTitle"] === data.profile.role;
        personDetails = JSON.stringify({ type: ld["@type"], name: ld["name"], hasImage: Boolean(ld["image"]) });
      } else if (ld["@type"] === "WebSite") {
        websiteOk = ld["name"] === data.profile.name && typeof ld["url"] === "string";
        websiteDetails = JSON.stringify({ type: ld["@type"], name: ld["name"], url: ld["url"] });
      }
    } catch (err) {
      personDetails = String(err);
    }
  }
  record("jsonld-person", personOk, personDetails);
  record("jsonld-website", websiteOk, websiteDetails);
}

// Content parity against data/profile.yaml
const expectedStrings = [
  data.profile.name,
  data.profile.role,
  ...data.experience.map((e) => e.company),
  ...data.projects.map((p) => p.name),
  ...data.projects.flatMap((p) => p.stats ?? []),
];
const missing = expectedStrings.filter((s) => !html.includes(s));
record(
  "profile-parity",
  missing.length === 0,
  missing.length === 0 ? `${expectedStrings.length} strings matched` : `missing: ${missing.join(" | ")}`
);

// Avatar WebP or initials fallback
const hasSourceAvatar = listDir("assets/images").some((f) => /^avatar\./i.test(f));
if (hasSourceAvatar) {
  const webpFiles = listDir("public/images").filter((f) => /\.webp$/i.test(f));
  const imgTag = html.match(/<img[^>]+>/i)?.[0] ?? "";
  const ok =
    webpFiles.length >= 1 &&
    /width="?84"?/i.test(imgTag) &&
    /height="?84"?/i.test(imgTag) &&
    new RegExp(`alt="?${data.profile.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"?`, "i").test(imgTag);
  record("avatar-webp", ok, ok ? `${webpFiles[0]} | ${imgTag}` : `webp=${webpFiles.join(",")} img=${imgTag}`);
} else {
  const ok = /class="[^"]*\bavatar\b[^"]*"/.test(html);
  record("avatar-fallback", ok, ok ? "initials fallback rendered" : "missing .avatar container");
}

// Security + immutable cache headers
const headers = existsSync("public/_headers") ? readFileSync("public/_headers", "utf8") : "";
const requiredHeaders = [
  "X-Content-Type-Options: nosniff",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "X-Frame-Options: DENY",
  "Cache-Control: public, max-age=31536000, immutable",
];
const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
record(
  "security-and-cache-headers",
  missingHeaders.length === 0,
  missingHeaders.length === 0 ? "all required directives present" : `missing: ${missingHeaders.join(" | ")}`
);

// Guard against stale `hugo server` output leaking localhost or livereload into public/
const prodFiles = ["public/index.html", "public/sitemap.xml", "public/robots.txt", "public/llms.txt"];
const leaks = prodFiles.filter((f) => {
  if (!existsSync(f)) return false;
  const content = readFileSync(f, "utf8");
  return /localhost:1313|livereload\.js/i.test(content);
});
record(
  "no-dev-server-leaks",
  leaks.length === 0,
  leaks.length === 0 ? "no localhost:1313 or livereload.js found" : `leaked in: ${leaks.join(", ")}`
);

const notFoundHtml = existsSync("public/404.html") ? readFileSync("public/404.html", "utf8") : "";
const notFoundOk = /name="?robots"? content="?noindex"?/i.test(notFoundHtml) && !/rel="?canonical"?/i.test(notFoundHtml);
record(
  "404-noindex-no-canonical",
  notFoundOk,
  notFoundOk ? "404 has noindex and omits canonical" : "404 missing noindex or still emits canonical"
);

const failed = results.filter((r) => !r.ok).length;
const report = {
  ok: failed === 0,
  checked: results.length,
  failed,
  results,
};

const outputPath = process.argv[2];
if (outputPath) {
  writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n", "utf8");
}

console.log(JSON.stringify(report, null, 2));
process.exit(failed === 0 ? 0 : 1);
