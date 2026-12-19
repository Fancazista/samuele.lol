# GEMINI.md — samuele.lol

## 1. Project Overview

Personal portfolio and technical writing/research site for **Samuele Lucariello**, hosted at `https://samuele.lol`.

- **Goal:** Present profile, experience, projects, and technical write-ups/research in an ultra-minimal, fast, distraction-free format.
- **Language:** Everything—site copy, bio, articles, metadata, code, filenames, CSS classes, comments, and commit messages—must be in **English**.
- **Stack:** Hugo (Static Site Generator), pure semantic HTML5, custom vanilla CSS, Markdown.
- **Hosting & CI/CD:** GitHub repository targeting Cloudflare Workers + Workers Static Assets (`cf` 1.0, configured in `cloudflare.config.ts`).
- **Philosophy:** Zero bloat. No third-party Hugo themes, no CSS frameworks, no unnecessary client-side JavaScript.

---

## 2. Visual & Design System

Defined in `DESIGN.md` (single source of truth for palette, typography, layout, components, and Stitch generation). Supports light, dark, and system themes via CSS custom properties and a minimal vanilla-JS theme switcher (`localStorage` + pre-paint inline script to avoid FOUC).

---

## 3. Architecture & Content Structure

- **Custom Theme:** Built from scratch directly inside `layouts/` and `assets/` (no external theme submodule).
- **Data-Driven Homepage:** Profile info, experience, and featured projects live in structured data files (`data/` or `hugo.toml`) so content is decoupled from templates and easy to maintain or fork.
  - **Name & Role:** Samuele Lucariello — Software Engineer.
  - **About:** Passionate about technology and the AI ecosystem, currently focused on AI, with a restless builder mindset (e.g., *"Always shipping."*).
  - **Links:**
    - GitHub: `https://github.com/Fancazista`
    - X: `https://x.com/Fancazistaa`
    - Email: `hey@samuele.lol`
- **Blog / Research Content:** Standard Markdown files in `content/writing/` (or `content/posts/`) with clean front matter (`title`, `date`, `description`, `tags`, `draft`).
- **Code Blocks:** Build-time syntax highlighting via Hugo's native Chroma engine (styled per `DESIGN.md`), zero client-side highlighting JS.

---

## 4. SEO, AEO & GEO Standards

Every build must output clean, machine-readable metadata for search engines and AI agents:

- **Core SEO:** Semantic HTML5 landmarks (`<main>`, `<header>`, `<article>`, `<section>`), `<link rel="canonical">`, Open Graph / Twitter meta tags, `sitemap.xml`, `robots.txt`, and RSS feed (`/index.xml`).
- **AEO (Structured Data):** Dynamic JSON-LD injected via partials:
  - Homepage: `Person` schema (with `sameAs` links to GitHub, socials, etc.).
  - Articles: `TechArticle` / `BlogPosting` schema populated from front matter.
- **GEO (AI Crawler Readiness):**
  - Pure static HTML with zero JS rendering dependency.
  - Custom Hugo Output Formats to auto-generate `/llms.txt` at the root (concise index of profile and articles) and clean `.md` versions of posts where useful.
- **Performance Target:** 100/100 across all Lighthouse categories (Performance, Accessibility, Best Practices, SEO).

---

## 5. Repository & Privacy Rules

Keep these rules whether the repository is private or public:

- **Never commit:** `.agents/hooks/`, local editor configs, API keys, private emails (use `hey@samuele.lol`), or unpublished sensitive drafts (`draft: true` files are still visible in public Git history).
- **Ignored Build Artifacts:** Ensure `public/`, `resources/_gen/`, and `.hugo_build.lock` stay in `.gitignore`.
- **Licensing:** Code, templates, stylesheets, `DESIGN.md`, and `.agents/skills/` are MIT-licensed (see `LICENSE`); personal content (`content/`, `data/profile.yaml`, personal images, and avatar) remains all rights reserved.
- **Code Conventions:** Use English for all code, filenames, CSS classes, comments, and commit messages.

---

## 6. Agent Guidelines

When working on this codebase:

1. **Follow `DESIGN.md`.** Use `DESIGN.md` as the single source of truth for all visual tokens, typography, layout, components, and motion rules (validate changes with `design.md lint DESIGN.md`). Do not add analytics scripts or JS libraries unless explicitly requested.
2. **Keep CSS lean and readable.** Derive CSS custom properties from `DESIGN.md` and use modern layout primitives (Flexbox/Grid). Avoid unnecessary nesting or utility bloat.
3. **Prefer build-time over runtime.** Solve problems with Hugo templates, partials, and static output rather than client-side scripts.
4. **Keep markup semantic and accessible.** Proper heading order (`h1` → `h2` → `h3`), readable contrast ratios, `alt` attributes, and keyboard-accessible focus states.
