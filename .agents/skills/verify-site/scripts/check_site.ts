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
  "public/favicon.ico",
  "public/favicon-32x32.png",
  "public/apple-touch-icon.png",
  "public/icon-192.png",
  "public/icon-512.png",
  "public/site.webmanifest",
];

for (const file of requiredFiles) {
  const ok = existsSync(file);
  record(`exists:${file}`, ok, ok ? `${readFileSync(file).length} bytes` : "missing");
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

// JSON-LD check (@graph: ProfilePage + Person + WebSite + SoftwareSourceCode)
const ldMatches = [...html.matchAll(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/gi)];
if (ldMatches.length === 0) {
  record("jsonld-profile-page", false, "missing application/ld+json script");
  record("jsonld-person", false, "missing application/ld+json script");
  record("jsonld-website", false, "missing application/ld+json script");
  record("jsonld-software-source-code", false, "missing application/ld+json script");
} else {
  let nodes: Array<Record<string, unknown>> = [];
  let parseErr = "";
  for (const m of ldMatches) {
    try {
      const ld = JSON.parse(m[1]) as Record<string, unknown>;
      if (Array.isArray(ld["@graph"])) {
        nodes = nodes.concat(ld["@graph"] as Array<Record<string, unknown>>);
      } else {
        nodes.push(ld);
      }
    } catch (err) {
      parseErr = String(err);
    }
  }
  const hasDeprecated = nodes.some((n) => n["@type"] === "HowTo" || n["@type"] === "FAQPage");
  record("jsonld-no-deprecated-types", !hasDeprecated, hasDeprecated ? "found HowTo or FAQPage" : "none");

  const profilePage = nodes.find((n) => n["@type"] === "ProfilePage");
  record(
    "jsonld-profile-page",
    Boolean(profilePage && profilePage["mainEntity"]),
    profilePage ? JSON.stringify({ type: profilePage["@type"], id: profilePage["@id"] }) : parseErr || "missing ProfilePage"
  );

  const person = nodes.find((n) => n["@type"] === "Person");
  const personOk = Boolean(person && person["name"] === data.profile.name && person["jobTitle"] === data.profile.role);
  record(
    "jsonld-person",
    personOk,
    person
      ? JSON.stringify({
          type: person["@type"],
          name: person["name"],
          hasImage: Boolean(person["image"]),
          knowsAboutCount: Array.isArray(person["knowsAbout"]) ? person["knowsAbout"].length : 0,
        })
      : parseErr || "missing Person JSON-LD"
  );

  const website = nodes.find((n) => n["@type"] === "WebSite");
  const websiteOk = Boolean(website && website["name"] === data.profile.name && typeof website["url"] === "string");
  record(
    "jsonld-website",
    websiteOk,
    website ? JSON.stringify({ type: website["@type"], name: website["name"], url: website["url"] }) : parseErr || "missing WebSite JSON-LD"
  );

  const repos = nodes.filter((n) => n["@type"] === "SoftwareSourceCode");
  record(
    "jsonld-software-source-code",
    repos.length >= 1,
    repos.length >= 1 ? JSON.stringify(repos.map((r) => ({ name: r["name"], codeRepository: r["codeRepository"] }))) : "missing SoftwareSourceCode"
  );
}

// OG cover image checks (homepage)
const hasSummaryLarge = /<meta name="?twitter:card"? content="?summary_large_image"?/i.test(html);
const ogImgMatch = html.match(/<meta property="?og:image"? content="?([^" >]+)"?/i);
const ogWidthOk = /<meta property="?og:image:width"? content="?1200"?/i.test(html);
const ogHeightOk = /<meta property="?og:image:height"? content="?630"?/i.test(html);
const ogTypeOk = /<meta property="?og:image:type"? content="?image\/(png|webp|jpeg)"?/i.test(html);
const ogAltOk = /<meta property="?og:image:alt"? content="?[^">]+"?/i.test(html);
const twImgOk = /<meta name="?twitter:image"? content="?[^">]+"?/i.test(html);
const twAltOk = /<meta name="?twitter:image:alt"? content="?[^">]+"?/i.test(html);
const ogUrl = ogImgMatch?.[1] ?? "";
const ogRelPath = ogUrl.replace(/^https?:\/\/[^/]+\//, "");
const ogLocalPath = join("public", ogRelPath);
const ogFileOk = Boolean(ogUrl && existsSync(ogLocalPath) && readFileSync(ogLocalPath).length > 0);
record(
  "og-cover-home",
  hasSummaryLarge && ogWidthOk && ogHeightOk && ogTypeOk && ogAltOk && twImgOk && twAltOk && ogFileOk,
  JSON.stringify({ url: ogUrl, summaryLarge: hasSummaryLarge, w1200: ogWidthOk, h630: ogHeightOk, fileExists: ogFileOk })
);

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

// Avatar WebP srcset (1x/2x/3x) or initials fallback
const hasSourceAvatar = listDir("assets/images").some((f) => /^avatar\./i.test(f));
if (hasSourceAvatar) {
  const webpFiles = listDir("public/images").filter((f) => /\.webp$/i.test(f));
  const imgTag = html.match(/<img[^>]+>/i)?.[0] ?? "";
  const hasSrcset = /1x/i.test(imgTag) && /2x/i.test(imgTag) && /3x/i.test(imgTag);
  const ok =
    webpFiles.length >= 4 &&
    hasSrcset &&
    /width="?84"?/i.test(imgTag) &&
    /height="?84"?/i.test(imgTag) &&
    new RegExp(`alt="?${data.profile.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"?`, "i").test(imgTag);
  record("avatar-webp", ok, ok ? `${webpFiles.length} webp variants | srcset=1x/2x/3x` : `webp=${webpFiles.length} img=${imgTag}`);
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
