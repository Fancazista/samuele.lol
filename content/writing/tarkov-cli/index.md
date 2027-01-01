---
title: "tarkov-cli: Escape from Tarkov CLI for AI Agents and Bots"
date: 2027-01-01
lastmod: 2027-01-01
description: "Zero-dependency Escape from Tarkov CLI and agent skill for Claude Code, Antigravity, Codex, and Discord bots. Local SQLite FTS5 cache over tarkov.dev & Wiki."
tags:
  - escape-from-tarkov
  - cli
  - ai-agents
  - claude-code
  - sqlite
  - open-source
repo: "https://github.com/Fancazista/tarkov-cli"
repoName: "tarkov-cli"
license: "https://opensource.org/licenses/MIT"
programmingLanguage: "TypeScript"
draft: false
---

[tarkov-cli](https://github.com/Fancazista/tarkov-cli) is an open-source, zero-dependency Escape from Tarkov CLI and AI agent skill written in TypeScript. It combines structured data from [`json.tarkov.dev`](https://json.tarkov.dev/) with guides, patch versions, and interactive map pins from the [Escape from Tarkov Fandom Wiki](https://escapefromtarkov.fandom.com/api.php) behind a local `node:sqlite` WAL and FTS5 cache. It runs on Node `>= 24.0.0` or Bun `>= 1.5.0` as one bundled file (`dist/tarkov.js`) with no API keys and no telemetry.

I built `tarkov-cli` (`v1.0.3`, commit `651ca99`) after a friend asked Claude about an Escape from Tarkov quest mid-raid and got vague, mixed-up answers. Now he keeps Claude open and talks to it hands-free while playing. Instead of alt-tabbing across wiki pages, flea trackers, and old forum threads, the agent runs `tarkov` locally and answers with current, structured facts. The same CLI works inside Claude Code, Antigravity, Codex, Grok Build, shell scripts, and Discord bots.

## Why does asking an AI agent about Tarkov fail without a CLI?

Escape from Tarkov information is scattered across patch-dependent wiki articles, separate flea price sites, interactive maps, and old Reddit threads. When a player asks a general-purpose LLM about a task, key, ammo stat, or Kappa requirement, the model either guesses from stale training data or summarizes conflicting web results.

That breaks down fastest during a raid:

- **High cost of alt-tabbing.** Stopping mid-game to search a quest item, check which door a key opens, or verify an extract wastes time and gets players killed.
- **Patch and mode drift.** Quest requirements, barters, crafts, and flea prices shift across wipes and differ between `regular`, `pve`, and `pvp-season` modes.
- **Incomplete requirement graphs.** Even live APIs do not tell the whole story on Kappa or Lightkeeper quest chains without cross-checking the Fandom Wiki.
- **Unstructured web noise.** Raw HTML pages burn context window tokens and hide the exact numbers an agent needs to answer a short voice question.

Pairing a thin `SKILL.md` file with a deterministic CLI fixes all four problems. The agent does not search the open web or memorize Tarkov patches. It runs a local command, reads compact JSON with source timestamps, and gives a direct answer.

## How many tokens does tarkov-cli save compared to web search?

When an AI agent searches the open web for Escape from Tarkov data, every intermediate step adds tokens before the answer:

- **Search result payloads.** One web search returns titles, URLs, and snippets across competing sites before the agent opens a page.
- **Page chrome and boilerplate.** Fetching a wiki article, flea tracker, or Reddit thread pulls in menus, sidebars, cookie banners, ads, and related links alongside a few lines of stats.
- **Multiple hops for one question.** Answering what Dorm room 314 marked key unlocks and what it costs forces separate fetches for key info, flea price, and quest links.
- **Retry loops on conflicting data.** When two pages disagree after a wipe, the agent runs more searches to reconcile them.
- **Compounding session context.** Over ten or twenty voice questions in one raid, web payloads stay in the conversation history and get re-sent on every turn.

`tarkov-cli` returns only the structured fields for the requested entity. Below are measured byte counts from `bunx tarkov-cli` (`v1.0.3`, `--no-wiki --format json`), converted with the `~4 chars/token` rule of thumb instead of a model-specific tokenizer:

| Command | Measured output | Est. tokens (`~4 chars/tok`) | What a single call replaces |
| :--- | :--- | :--- | :--- |
| `tarkov task get "Debut" --no-wiki --format json` | `2,536` bytes | `~634` | Web search + wiki quest page scrape |
| `tarkov item get "LEDX" --with-prices --no-wiki --format json` | `4,352` bytes | `~1,088` | Web search + item wiki page + flea price tracker |
| `tarkov key get "Dorm room 314 marked key" --no-wiki --format json` | `4,954` bytes | `~1,239` | Web search + key page + lock list + price/task lookups |

Compact views using `--format tsv` and `--no-wiki` shrink the output further. The agent answers a voice question in one call instead of multiple search-and-fetch turns.

## How does tarkov-cli work?

`tarkov-cli` sits between any caller, such as an AI agent, a Discord bot, or a terminal user, and two public data sources. Every lookup checks a local SQLite database first, refreshes only when a resource is missing or past its TTL, and returns predictable stdout formats and exit codes.

![How tarkov-cli grounds AI agents and bots in structured game data](01_agent_lookup_flow.png "Architecture of tarkov-cli connecting AI agents, Discord bots, and terminal users to a local node:sqlite FTS5 cache over json.tarkov.dev and the EFT Fandom Wiki.")

*Sources: `Fancazista/tarkov-cli` (`v1.0.3`, commit `651ca99`), `README.md`, `src/cli/help.ts`, `src/store/db.ts`, and `src/sources/fandom/client.ts`.*

### Local `node:sqlite` cache with FTS5 full-text search

The CLI stores cached data in `XDG_CACHE_HOME/tarkov-cli/tarkov.sqlite` using Node's built-in `node:sqlite` (`DatabaseSync`) in WAL mode, with zero native addons or external npm dependencies. Two FTS5 virtual tables (`entities_fts` and `wiki_pages_fts`) power fast prefix search across items, tasks, maps, traders, bosses, hideout stations, and wiki guides.

Additional tables store `resources` (ETags, `Last-Modified`, `bodyHash`, expiration timestamps, and game version), `item_prices`, `price_history`, `wiki_link_map`, `map_pins`, `sync_checkpoints`, and `locks`.

### Volatility-tiered caching and ETag revalidation

Not every Tarkov endpoint changes at the same speed. `src/sync/engine.ts` assigns each resource to one of five volatility tiers so live prices stay current without hammering static patch data or wiki pages.

![Cache TTL by volatility tier keeps live prices fresh and guides local](02_cache_volatility_tiers.png "Log-scale comparison of tarkov-cli cache TTL durations across volatility tiers and auxiliary caches.")

*Sources: `Fancazista/tarkov-cli` (`v1.0.3`, commit `651ca99`), `TIER_TTL_MS`, `PRICE_HISTORY_TTL_MS`, and `NEGATIVE_WIKI_TTL_MS` in `src/sync/engine.ts`.*

| Tier / cache entry | TTL | Covered data |
| :--- | :--- | :--- |
| `economy-live` | `10 min` | Flea market prices and server status |
| `price_history` | `1 hr` | Historical flea price series per item |
| `season` | `6 hr` | Active PvP season summary |
| `static-patch` | `24 hr` | Items, tasks, maps, traders, hideout, barters, and crafts |
| `wiki-content` | `7 days` | Fandom wiki guides (`24 hr` negative TTL when a page is missing) |
| `wiki-map` | `7 days` | Interactive Fandom map pin coordinates |

When a cached entry expires, `tarkov-cli` sends `ETag` and `Last-Modified` headers for conditional HTTP `304` revalidation instead of redownloading unchanged payloads. Passing `--refresh` bypasses TTL and forces revalidation. Passing `--offline` reads from SQLite only and never touches the network.

### Deterministic exit codes and agent-first output

When stdout is piped from an agent tool call or a bot subprocess, `tarkov-cli` switches to JSON. Interactive terminals receive Markdown (`--format md`), and scripts can request compact tables (`--format tsv`). Every JSON response attaches a `sources[]` array containing `stale`, `fetchedAt`, and `fallbackFrom` metadata so callers know how fresh a price or guide is before quoting it.

![Deterministic exit codes let agents and bots recover without guessing](03_exit_code_contract.png "Exit codes 0 through 4 in tarkov-cli and the expected recovery action for AI agents and Discord bots.")

*Sources: `Fancazista/tarkov-cli` (`v1.0.3`, commit `651ca99`), `EXIT_CODES` and `exitCodeForError()` in `src/domain/types.ts`, and `src/cli/help.ts`.*

Batch lookups via `--stdin` accept one query per line on `search`, `item get`, `task get`, `key get`, and `price get`. Partial batch failures exit `0` with an `errors[]` list; if every query in the batch fails, the CLI exits `3` or `4` and lists all failed items. On ambiguous matches (exit `4`), the JSON payload includes `candidates[]` and a ready-to-run `nextCommand` using `--id <bsgId>`.

## What can you do with tarkov-cli while playing?

### Hands-free voice companion with Claude or another AI agent

This is the workflow that prompted the project. Install the plugin in Claude Code, Antigravity, Codex, or Grok Build, keep voice chat or dictation open on a second screen, and ask multi-step raid questions:

- **Single-raid multi-task route.** "Draft me a path to finish Checking, Golden Swag, and Delivery from the Past on Customs in one raid. Check the keys I need, pull the map pins and extracts, optimize the order for distance, and name the closest extract when I finish."
- **Gunsmith shopping list.** "Give me the build for Gunsmith Part 4 with the parts list, which trader sells each attachment, current flea prices, and whether any barter is cheaper."
- **Bag and stash triage.** "I just looted a LEDX, a Graphics Card, and a Military Flash Drive. Tell me which ones I need for quests or hideout upgrades and which ones I can sell on the flea now."
- **Ammo and loadout comparison.** "Compare M855A1, M856A1, and M995 stats, trader availability, and flea prices per round, then pick the best value."
- **Kappa and Lightkeeper chain check.** "Pull Shooter Born in Heaven and Collector with their wiki guides and prerequisite chains, and list what still blocks Kappa."
- **Pre-raid briefing.** "Check Tarkov server status, whether my cached data is behind the latest patch, and Reshala's spawn chances on Customs. Update the cache if a patch dropped."

`tarkov-cli` handles `--stdin` batching, map pins, task chains, barters, crafts, prices, and wiki guides as JSON. The agent chains two or three local calls and builds the answer without web scraping.

Pair `tarkov-cli` with a screen-aware voice assistant, such as ChatGPT with live screen sharing or a desktop vision mode, and you do not have to read item names, map spots, or quest titles out loud. The assistant reads your game screen, queries `tarkov-cli` through the skill for current data, and talks you through the raid.

The bundled `skills/tarkov/SKILL.md` tells the agent to resolve `tarkov` on `PATH` or fall back to `bunx tarkov-cli` and `npx -y tarkov-cli`. It instructs the agent to pass `--format json` when parsing, `--no-wiki` when only `tarkov.dev` data is needed, and `tarkov task get "<name>" --with-guide` before answering Kappa or Lightkeeper questions.

### Discord bot or custom automation addon

`tarkov-cli` ships as a single-file binary with zero API keys, five exit codes, and JSON output when piped. Any Discord bot, Twitch bot, Stream Deck script, or MCP wrapper can shell out to it without reimplementing upstream API clients or rate limiters.

```bash
# Single lookup returning structured JSON when piped
tarkov item get "LEDX" --with-prices --with-tasks

# Batch price check from stdin (one query per line)
printf "LEDX\nSalewa\n" | tarkov price get --stdin --format json

# Fast local-only lookup during a raid (never hits network)
tarkov key get "Dorm room 314 marked key" --offline --format json
```

For Discord bots serving multiple servers, running `tarkov cache sync --all` on a schedule keeps `tarkov.sqlite` warm locally. Individual slash commands can then call `tarkov ... --offline --format json` with zero upstream rate-limit risk.

## Which upstream quirks break naive Tarkov tools?

Anyone building an Escape from Tarkov CLI or bot hits undocumented API traps. `tarkov-cli` documents these in `AGENTS.md` and handles them in `src/sources/`:

| Upstream quirk | Naive failure | How `tarkov-cli` handles it |
| :--- | :--- | :--- |
| `api.tarkov.dev/graphql` returns HTTP `410`; `status.tarkov.dev` returns HTTP `502` | Hardcoded GraphQL and status URLs break | Uses `https://json.tarkov.dev/` and `https://json.tarkov.dev/status` |
| Base `json.tarkov.dev` payloads hold localization keys, not English text | Items and tasks display raw key IDs | Merges `_{lang}` translation maps for all translatable endpoints |
| `json.tarkov.dev` omits the game patch version string | Cannot tell if cached data is behind a new wipe or patch | Reads patch versions from Fandom `Template:Gameversion` |
| `regular/tasks` flags `kappaRequired` and `lightkeeperRequired` come from an incomplete graph | Wrong answers on Kappa quest checks | Instructs agents via `SKILL.md` to cross-check Fandom with `--with-guide` |
| `tarkov.dev` splits maps such as `Ground Zero`, `Factory`, and `The Lab` variants | Broken many-to-one wiki joins | Maps variants onto a single Fandom wiki page and `Map:` page |
| Fandom `/api/v1` returns HTTP `403`, and Cargo / Portable Infoboxes / `GeoJson` are absent | Standard MediaWiki wrappers return empty data | Calls `api.php` with `format=json&formatversion=2&maxlag=5` and a `1.5 rps` token bucket |
| `action=getmapsdrawerdata` omits `Interchange`, `Terminal`, and `Icebreaker` | Missing interactive map pins | Enumerates maps via `list=allpages&apnamespace=2900` and `prop=revisions` |
| Non-English Fandom sibling wikis are incomplete | Missing guides for `--wiki-lang` users | Falls back to `en` when localized pages are missing |

## How do you install tarkov-cli and the agent skill?

No global installation or config file is required. Defaults (`en` language and `regular` mode) work out of the box.

### Install as an AI agent plugin

| Agent host | Install command |
| :--- | :--- |
| **Antigravity** | `agy plugin install https://github.com/Fancazista/tarkov-cli` |
| **Claude Code** | `claude plugin marketplace add Fancazista/tarkov-cli` then `claude plugin install tarkov-cli@fancazista-tarkov-cli` |
| **Grok Build** | `grok plugin install https://github.com/Fancazista/tarkov-cli` |
| **Codex CLI** | Run `/plugins` and add `Fancazista/tarkov-cli` |
| **ChatGPT** | **Admin > Plugins > Add > Import marketplace** and paste `https://github.com/Fancazista/tarkov-cli` |
| **Any other agent** | `tarkov setup --install-skill all` (or target `claude`, `gemini`, `codex`, `agents`, or `--skill-dir <path>`) |

### Run or install the CLI directly

```bash
# Run immediately with no global install
npx tarkov-cli search LEDX
bunx tarkov-cli search LEDX

# Or install globally (Node >= 24.0.0 or Bun >= 1.5.0)
npm install -g tarkov-cli
bun install -g tarkov-cli
```

Customize defaults only if you play in another language or mode (for example `pve` or `pvp-season`):

```bash
tarkov setup --lang en --mode regular
```

### Core commands reference

| Command | Purpose |
| :--- | :--- |
| `tarkov search <query>` | FTS5 search across items, tasks, maps, traders, and bosses (`--kind`, `--limit`, `--stdin`) |
| `tarkov item get <query\|id>` | Item specs with `--with-prices`, `--with-recipes`, `--with-tasks`, `--with-history`, `--with-mods` |
| `tarkov task get <query\|id>` | Quests with `--with-guide`, `--with-dialogue`, and `--with-chain` |
| `tarkov key get <query\|id>` | Keys, doors/locks, flea prices, and required tasks |
| `tarkov map get <name>` | Extracts, bosses, locks, and interactive wiki pins (`--with-pins --pin-category`) |
| `tarkov price get <query\|id>` | Flea and trader prices with optional `--history` and `--currency` |
| `tarkov barter list` / `craft list` | Trader barters and hideout crafts filtered by `--item`, `--trader`, or `--station` |
| `tarkov boss get\|list` / `trader get\|list` | Boss spawn chances, equipment, goon reports, and trader loyalty levels |
| `tarkov hideout get\|list` | Hideout stations and upgrade requirements by `--level` |
| `tarkov guide get\|search <topic>` | Direct access to Fandom wiki guides and changelogs |
| `tarkov status` / `update` / `cache` | Server status, ETag patch refresh, and SQLite cache inspection or sync |

## Frequently asked questions

### Does tarkov-cli need an API key or account?

No. `tarkov-cli` fetches public data from `json.tarkov.dev` and `escapefromtarkov.fandom.com`, stores no API keys, and sends no telemetry.

### Can I use tarkov-cli inside a Discord bot or custom agent?

Yes. Pipe output from `tarkov` into your bot or agent runtime. When stdout is piped, the CLI outputs JSON, supports `--stdin` batching, returns exit codes `0` through `4`, and supports `--offline` lookups against the local SQLite cache.

### Does it work offline during a raid?

Yes. Once entries are cached, or after running `tarkov cache sync --all`, pass `--offline` to read from `tarkov.sqlite` only. Missing records exit with code `3` and error code `OFFLINE_MISS`.

### How is tarkov-cli licensed?

Code and `skills/tarkov/SKILL.md` are MIT-licensed. No upstream game data, wiki dumps, or map SVGs are bundled in the repository. Runtime data remains under its upstream terms: `json.tarkov.dev` follows `tarkov.dev/robots.txt` (`Content-Signal: search=yes,ai-train=no,use=reference`), and Escape from Tarkov Fandom Wiki text and media are licensed under CC BY-NC-SA 3.0. Escape from Tarkov names and game assets belong to Battlestate Games.
