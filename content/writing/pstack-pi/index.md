---
title: "pstack for Pi Agent: Porting pstack 1:1 with pstack-pi"
date: 2027-01-02
lastmod: 2027-01-02
description: "Install and understand pstack-pi, an unofficial 1:1 port of pstack for the Pi coding agent with 60 skills, 22 playbooks, 2 subagents, and a 92-token catalog."
tags:
  - pi-agent
  - pstack
  - poteto-mode
  - agent-workflows
  - open-source
  - typescript
repo: "https://github.com/Fancazista/pstack-pi"
repoName: "pstack-pi"
license: "https://opensource.org/licenses/MIT"
programmingLanguage: "TypeScript"
draft: false
---

[pstack-pi](https://github.com/Fancazista/pstack-pi) is an unofficial 1:1 port of Lauren Tan's ([`@poteto`](https://x.com/poteto)) [`pstack`](https://github.com/cursor/plugins/tree/main/pstack) workflow pack for the [Pi coding agent](https://pi.dev/) (`@earendil-works/pi-coding-agent` `1.12.0+`). It packages all `60` skills, `22` playbooks, and `2` subagents under MIT attribution, pinned to upstream `cursor/plugins` SHA `6806285baa693aa11896f68bdb1b9d12d54ff779` (commit `eea3f1d`, version `0.15.51-pi.1`).

Because `59` skills keep `disable-model-invocation: true`, only `1` skill (`setup-pstack`) enters Pi's live discovery catalog. That uses `92` estimated tokens (`0.46%` of a `20,000`-token cap) out of `4,105` total description tokens.

> Using Google Antigravity instead of Pi? Use [`pstack-antigravity`](https://github.com/Fancazista/pstack-antigravity) and read [Porting pstack 1:1 to Google Antigravity](/writing/pstack-antigravity/).

## What is pstack-pi?

`pstack-pi` brings `poteto-mode` and its engineering principles, playbooks, and review agents to Pi without copying stale Cursor paths or bundling custom replacements for tools Pi packages already ship. Upstream `pstack` assumes Cursor's built-in tools (`Task`, `TodoWrite`, `AskQuestion`, `.cursor/rules/`). Pi takes the opposite design and starts with a minimal core (`read`, `write`, `edit`, `bash`, `grep`, `find`, `ls`), adding delegation, checklists, and dynamic skill discovery through opt-in packages.

![How pstack-pi ports and validates upstream cursor/plugins](01_architecture_port.png "Architecture of the upstream pin, sync script, Pi package layout, and CI validation gate.")

*Sources: `Fancazista/pstack-pi` at commit `eea3f1d`, `UPSTREAM.json`, `package.json`, `scripts/sync-upstream.ts`, `scripts/validate.ts`, and GitHub Actions run `53229914907`.*

Every shipped file inside `pstack-pi` has one clear job.

- **`60` skills under `skills/`.** Includes `24` `principle-*` skills and `36` workflow and utility skills such as `poteto-mode`, `setup-pstack`, `architect`, `arena`, `swarm`, `interrogate`, `how`, `why`, `recall`, `tdd`, `statechart`, `technical-writing`, and `unslop`.
- **`59` manual skills and `1` auto-invokable skill.** All `59` upstream skills that set `disable-model-invocation: true` keep that flag. Users invoke them via `/skill:<name>`, and parent agents read leaf `SKILL.md` files via `read` with absolute paths. Only `setup-pstack` stays visible for automatic discovery.
- **`22` playbooks under `skills/poteto-mode/playbooks/`.** Covers `authoring-a-skill`, `autonomous-run`, `autopilot-full`, `autopilot-stack`, `babysit`, `bug-fix`, `eval`, `feature`, `hillclimb`, `investigation`, `multi-phase-plan`, `opening-a-pr`, `pause-safely`, `perf-issue`, `prototype`, `refactoring`, `runtime-forensics`, `session-pickup`, `shipping`, `trace-forensics`, `visual-parity`, and `worktree-cleanup`.
- **`2` package agents under `agents/`.** Both `poteto-agent.md` and `comment-sicko.md` are registered through `package.json` under `pi-subagents.agents`. Each sets `allowNestedSubagents: false` and omits `subagent` from `tools`.
- **`1` zero-dependency boundary extension.** `extensions/pstack-pi.ts` covers only the two runtime checks that Pi cannot declare in `package.json`. It warns on missing companion tools at `session_start` and injects `~/.pi/agent/pstack-models.md` at `before_agent_start`.
- **Weekly upstream sync.** `UPSTREAM.json` pins SHA `6806285`, and `scripts/sync-upstream.ts` runs every Monday (`0 6 * * 1`) via `.github/workflows/sync-upstream.yml` to report upstream drift without overwriting Pi-specific files.

## How do you install pstack for Pi agent?

Install the three companion packages first, then install `pstack-pi` in Pi `1.12.0` or newer.

1. Install the companion packages:

```bash
pi install npm:pi-subagents npm:@howaboua/pi-better-skills-tool npm:@juicesharp/rpiv-todo
```

2. Install `pstack-pi` directly from GitHub:

```bash
pi install git:github.com/Fancazista/pstack-pi
```

If you want to inspect the files or run the validation gate first, clone the repository locally and install the folder:

```bash
git clone https://github.com/Fancazista/pstack-pi.git
cd pstack-pi
bun run scripts/validate.ts
bun test extensions/pstack-pi.test.ts
pi install .
```

3. Open a fresh Pi session and run `/skill:setup-pstack`. The skill detects your configured models via `pi --list-models`, asks for a reasoning budget (`large`, `medium`, or `small`), and writes both `~/.pi/agent/pstack-models.md` and `subagents.agentOverrides` inside `~/.pi/agent/settings.json`.

4. Start a task with `/skill:poteto-mode` and state what outcome you want verified.

## Why does porting pstack to Pi differ from Google Antigravity?

If you read my earlier write-up on [pstack-antigravity](/writing/pstack-antigravity/), the directory layout looks familiar. Both ports keep the same `60` skills, `22` playbooks, `2` subagents, `UPSTREAM.json` pin, and strict CI gate. At runtime, Google Antigravity ships a batteries-included platform while Pi composes small packages around a lean core.

| Design decision | Cursor (upstream `pstack`) | Google Antigravity (`pstack-antigravity`) | Pi (`pstack-pi`) |
| :--- | :--- | :--- | :--- |
| Upstream SHA pin | `main` source | `3f7f415` (Dec 24, 2026) | `6806285` (Jan 2, 2027) |
| Package manifest | `.cursor-plugin/plugin.json` | `plugin.json` (root) | `package.json` (`pi.skills`, `pi.extensions`, `pi-subagents.agents`) |
| Subagent delegation | Built-in `Task` tool | Built-in `invoke_subagent` (always async) | Companion package `pi-subagents` (`subagent`, `subagent_wait`) |
| Checklists | Built-in `TodoWrite` | Built-in `update_steps` | Optional `todo` (`@juicesharp/rpiv-todo`), plain-list fallback |
| Structured prompts | Built-in `AskQuestion` | Built-in `ask_question` | Plain text only |
| Model routing storage | `~/.cursor/rules/pstack-models.mdc` | `~/.gemini/config/rules/pstack-models.md` | `~/.pi/agent/pstack-models.md` plus `settings.json` overrides |
| Rule injection | `alwaysApply: true` | Always-on Markdown rule | `extensions/pstack-pi.ts` (`before_agent_start` hook) |
| Model identifier format | Cursor slugs (`claude-opus-*`) | Tier aliases (`pro`, `inherit`, `flash`) or plan labels | `provider/model:thinking` from `pi --list-models` |
| Install command | Cursor plugin install | `agy plugin install` | `pi install git:github.com/Fancazista/pstack-pi` |

Two practical consequences follow from Pi's design. First, `pstack-pi` cannot assume subagents or checklists exist unless the user installed those packages, which is why `extensions/pstack-pi.ts` checks `pi.getAllTools()` at startup. Second, Pi talks directly to arbitrary providers configured by the user, so model routing skips fixed tier tables and reads `pi --list-models` live.

## Which Pi companion packages does pstack-pi use?

Rather than re-implementing subagent loops, skill registries, or checklist widgets inside one monolithic repo, `pstack-pi` declares standard Pi packages in `package.json` `peerDependencies`.

| Package | Tier | Minimum version | What it provides | Primary tools or commands |
| :--- | :--- | :--- | :--- | :--- |
| [`pi-subagents`](https://github.com/nicobailon/pi-subagents) | Required | `>=0.91.0` | Delegation, parallel fan-out, git worktrees, package agent loading | `subagent`, `subagent_wait`, `subagent_agents`, `subagent_status`, `subagent_workflow`, `subagent_schedule` |
| [`@howaboua/pi-better-skills-tool`](https://github.com/IgorWarzocha/howaboua-agent-stuff) | Required | `>=0.0.20` | On-demand skill discovery and reads for non-DMI skills | `skills` |
| [`@juicesharp/rpiv-todo`](https://github.com/juicesharp/rpiv-mono) | Recommended | `>=2.16.0` | Session-isolated multi-step playbook checklists | `todo` (falls back to plain-list updates if omitted) |
| `pi-web-access` | Optional | Any | Web research, source checking, and page fetching | `web_search`, `source_check`, `fetch_content` |
| `pi-lens` | Optional | Any | AST search, blast-radius reports, LSP navigation, diagnostics | `module_report`, `ast_grep_*`, `lsp_navigation`, `lens_diagnostics` |
| `@howaboua/pi-unicode-charts` | Optional | Any | Rendered TUI charts for summaries and benchmarks | Fenced `chart` blocks |

`docs/harness/pi.md` also notes three UI-only packages (`pi-context-view`, `pi-btw`, and `@howaboua/pi-cache-hit-predictor`) for reference. None of them expose LLM tool calls, so `pstack-pi` does not depend on them.

## How do Cursor tools and paths map to Pi 1.12.0?

Every Cursor tool name, config path, and transcript location in upstream `pstack` maps to a documented Pi equivalent in `docs/harness/pi.md`.

### Tool mapping

| Upstream (`pstack` on Cursor) | Pi `1.12.0` equivalent | Porting note |
| :--- | :--- | :--- |
| `Task` tool | `subagent` (`pi-subagents`) | Parallel fan-out uses multiple calls; call `subagent_wait` to block for results. |
| `subagent_type: "generalPurpose"` | `worker` or `delegate` (`pi-subagents`) | Full toolset agent for implementation slices. |
| `readonly: true` | `scout` or `researcher` (`pi-subagents`) | Read-only exploration and research agent. |
| `poteto-agent`, `comment-sicko` | `poteto-agent`, `comment-sicko` (`agents/*.md`) | Registered via `package.json` `pi-subagents.agents`. Nested spawns stay disabled. |
| Worktree / isolated worker | `worktree: true` (`pi-subagents`) | Runs the subagent inside an isolated git worktree. |
| `TodoWrite` / todolist tool | `todo` (`@juicesharp/rpiv-todo`) | Falls back to a plain Markdown checklist in the reply when absent. |
| `AskQuestion` | Plain text | Pi has no modal question dialog, so ask concisely only when blocked. |
| Run a skill (`/name`) | `/skill:<name>` or `read` | Manual skills run via `/skill:<name>`; agents read leaf `SKILL.md` files by absolute path. |
| Discover auto-callable skills | `skills` (`@howaboua/pi-better-skills-tool`) | Exposes only `setup-pstack`, which omits `disable-model-invocation: true`. |
| `StrReplace` / file edits | `edit`, `write`, `read` | Built-in Pi file tools. |
| `Shell` | `bash` | Built-in Pi shell tool. |
| `Grep`, `Glob` | `grep`, `find`, `ls` | Built-in Pi search tools, plus `git grep` inside Git repositories. |
| Image generation | `models.generateImages()` in `codemode` | Available when `codemode` is enabled in Pi. |
| `codemode` / `tool_search` | `subagent` and `subagent_wait` stay direct | Helper `subagent_*` tools resolve via `tool_search` or `codemode`. |

### Config, package, and transcript paths

| Concept | Cursor path | Pi path |
| :--- | :--- | :--- |
| Package manifest | `.cursor-plugin/plugin.json` | `package.json` (`pi.skills`, `pi.extensions`, `pi-subagents.agents`) |
| Project skills | `.cursor/skills/<name>/SKILL.md` | `.pi/skills/<name>/SKILL.md` |
| Global skills | `~/.cursor/skills/<name>/SKILL.md` | `~/.pi/agent/skills/<name>/SKILL.md` |
| Installed npm packages | `~/.cursor/plugins/` | `~/.pi/agent/npm/node_modules/<pkg>/` |
| Installed git packages | `~/.cursor/plugins/` | `~/.pi/agent/git/**/<pkg>/` |
| Model routing rule | `~/.cursor/rules/pstack-models.mdc` | `~/.pi/agent/pstack-models.md` |
| Agent model overrides | Not applicable | `~/.pi/agent/settings.json` (`subagents.agentOverrides`) |
| Session transcripts | `~/.cursor/projects/<slug>/agent-transcripts/` | `~/.pi/agent/sessions/--<slug>--/*.jsonl` |

## How does the boundary extension handle model routing?

Pi core loads `skills/` and `extensions/` from `package.json`, but it has no native `alwaysApply: true` rule file like Cursor and no built-in pre-check for peer companion packages. `extensions/pstack-pi.ts` fills those two gaps in roughly 85 lines of TypeScript with zero extra commands or duplicate wrappers.

![Pi delegates tools to companion packages and injects model rules per turn](02_extension_and_models.png "Two-layer setup flow between companion package checks, /skill:setup-pstack, and synchronized local config files.")

*Sources: `Fancazista/pstack-pi` `extensions/pstack-pi.ts`, `extensions/pstack-pi.test.ts`, and `skills/setup-pstack/SKILL.md`.*

1. **Tool check on `session_start`.** Reads `pi.getAllTools()` and checks for `subagent` (required), `skills` (required), and `todo` (optional). If any are missing, it emits one non-blocking warning with the exact `pi install npm:...` command. It calls `ctx.ui.notify(..., "warning")` in interactive UI sessions and falls back to `console.warn` in headless runs.
2. **Dynamic rule injection on `before_agent_start`.** Reads `~/.pi/agent/pstack-models.md` via `getAgentDir()` and writes its trimmed text to `event.systemPromptOptions.sections.pstack_models`. It never touches `sections.skills`. Because the hook reads the file on each turn, edits made by `/skill:setup-pstack` take effect without running `/reload`.
3. **Synchronized overrides in `settings.json`.** `/skill:setup-pstack` also updates `subagents.agentOverrides` for `poteto-agent` (using the `feature, refactoring` role) and `comment-sicko` (using the `judgment and prose` role). If a role uses an alias (`inherit`, `inherit-parent`, or `auto`), it omits `model` so the subagent follows the parent chat model. Other keys in `~/.pi/agent/settings.json` stay untouched.

The `pstack-models.md` rule tracks nine roles (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`, `arena runners`, `arena cross-judge pool`, `swarm workers`, and `interrogate reviewers`). Budgets step `:thinking` suffixes across `xhigh`, `high`, `medium`, and `low`:

- **`large`.** Keeps `xhigh` for code, prose, judgment, and panel seats (`high` for `swarm workers`).
- **`medium`.** Steps each role down one notch (`xhigh` to `high`, `high` to `medium`).
- **`small`.** Steps each role down two notches (`xhigh` to `medium`, `high` to `low`).

Every real `provider/model` written must come verbatim from `pi --list-models`. If `pi --list-models` reports only one provider, `/skill:setup-pstack` warns that cross-vendor judging (`arena` Phase C, `interrogate` panels, and `show-me-your-work` trail review) falls back to single-vendor or skipped judging until you configure a second provider.

## How big is pstack-pi in Pi's context window?

Shipping `60` skills looks expensive until you separate the live discovery catalog from the full description pool. Both `@howaboua/pi-better-skills-tool` and `pi-subagents` hide any skill marked `disable-model-invocation: true` from automatic discovery.

![Only 92 tokens enter Pi's live skill catalog out of 4,105 total tokens](03_token_footprint.png "Measured startup token footprint and component counts from GitHub Actions run 53229914907.")

*Sources: `bun run scripts/validate.ts` in GitHub Actions run `53229914907` on commit `eea3f1d` (`[validate] skills=60 agents=2 dmi=59/59 catalogTokens=92 totalEstTokens=4105/20000`).*

| Metric | Measured value | Share of `20,000`-token cap | What it covers |
| :--- | :--- | :--- | :--- |
| Live discovery catalog (`catalogTokens`) | `92` est. tokens | `0.46%` | `setup-pstack` only (the single non-DMI skill) |
| Hidden DMI descriptions | `4,013` est. tokens | `20.07%` | `59` manual skills plus `2` agent wrappers excluded from auto-discovery |
| Total description footprint (`totalEstTokens`) | `4,105` est. tokens | `20.53%` | Combined budget guard across all `60` skills and `2` agents |
| Headroom below cap | `15,895` est. tokens | `79.48%` | Reserved for project skills, rules, and other Pi packages |

These token counts are deterministic character-based estimates from `scripts/validate.ts` (`Math.ceil((chars + entries * 40) / 4)`), not output from a provider-specific tokenizer. Running `pi-subagents` and `@howaboua/pi-better-skills-tool` keeps the live prompt budget clean while letting parent agents load any `principle-*` skill or playbook via `read` when needed.

## What does the CI validation gate verify?

Every push and pull request runs `.github/workflows/validate.yml` on `ubuntu-latest`. On commit `eea3f1d` (run `53229914907`, `1m 28s` total), every check passed.

- **Frontmatter, size, and DMI checks (`scripts/validate.ts`).** Confirms `60` skills, `2` agents, `59/59` required `disable-model-invocation: true` flags from `UPSTREAM.json`, max `24,000` bytes and `800` lines per file, max `64`-char skill names, max `1,024`-char descriptions, and balanced inline backticks.
- **Dual anti-bleed scan.** Unlike a single-target port, `pstack-pi` blocks leaks from both upstream Cursor (`16` patterns including `.cursor/`, `.cursor-plugin`, `Task`, `subagent_type`, `generalPurpose`, `TodoWrite`, `AskQuestion`, `pstack-models.mdc`, `alwaysApply: true`, and `cursor-team-kit`) and `pstack-antigravity` (`8` patterns including `invoke_subagent`, `update_steps`, `ask_question`, `agy plugin`, `~/.gemini/config/`, `gemini-code-assist`, `ANTIGRAVITY_STATUS.md`, and `pstack-antigravity` outside the single credit line in `README.md`). It also scans text files for hardcoded local OS user paths.
- **Optional Pi runtime check.** When `@earendil-works/pi-coding-agent` is resolvable locally (or passed via `--pi-root`), `scripts/validate.ts` runs Pi's own `loadSkills()` loader. On GitHub Actions, Pi is not installed, so that step logs a single `[WARN]` and skips cleanly.
- **Extension unit tests (`bun test extensions/pstack-pi.test.ts`).** `13 pass`, `0 fail` in `8.00ms`. Covers missing-tool detection, UI vs headless warnings, blank/absent `pstack-models.md` handling, and preserving `sections.skills`.
- **Bundled script suites.** `skills/poteto-mode/scripts/watch-pr` passes `54` tests (`0 fail`) across `3` files in `48.00ms`. `skills/statechart/scripts` runs under Node `24` and reports `403 pass`, `0 fail`, `88 skipped`, `0 todo` in `78,319.97ms`.

## What is deferred or unsupported on Pi?

Pi focuses on local, composable terminal coding rather than hosted cloud bots. `pstack-pi` isolates Cursor-only automation code and documents every gap directly:

- **`automations/benny/` is deferred.** It depends on Cursor Automations, Slack webhooks, and `.cursor/settings.json`. It stays untouched under `experimental/benny/` with a lightweight rewrite sketch in `experimental/benny/PI_STATUS.md`.
- **Cursor-only bot APIs are skipped.** `make-bot-ui` webhook calls (`api2.cursor.sh/automations`, `update_state`, `SendToUser`), Bugbot triggers, and Cursor Projects dashboard state do not exist in Pi. Existing Bugbot PR review threads can still be handled as normal GitHub comments via `gh`.
- **No structured modal question dialog.** Pi omits a built-in equivalent to `AskQuestion`, so `/skill:setup-pstack` and blocked workflows ask concise plain-text questions.
- **Manual upstream sync.** `scripts/sync-upstream.ts` opens a weekly report PR when `cursor/plugins` `main` moves ahead of `6806285`, leaving merges under human review so Pi mappings are never overwritten silently.
- **Single-provider setups lose cross-vendor judging.** If `pi --list-models` exposes one provider, multi-model panels run on that single vendor or skip cross-judging.

## Frequently asked questions

### Does pstack-pi work with Pi's `automate-me` workflow?

Yes. `/skill:automate-me` reads your recent Pi session transcripts from `~/.pi/agent/sessions/--<slug>--/*.jsonl`, drafts a `<your-name>-mode` skill based on your real history, and routes work through `pstack-pi` underneath.

### Do I need to restart or reload Pi after changing models?

Changes to `~/.pi/agent/pstack-models.md` apply on the next turn without running `/reload` because `extensions/pstack-pi.ts` re-reads the file inside `before_agent_start`. Changes mirrored into `~/.pi/agent/settings.json` (`subagents.agentOverrides` for `poteto-agent` and `comment-sicko`) apply when you start a new session.

### Can I use pstack-pi without `@juicesharp/rpiv-todo`?

Yes. `@juicesharp/rpiv-todo` is marked `optional: true` in `package.json`. You will see one non-blocking startup warning noting the install command, and playbooks fall back to keeping a plain Markdown checklist in your reply.

### Is pstack-pi affiliated with Cursor or Pi?

No. `pstack-pi` is an unofficial community port under MIT license. Original skills, playbooks, principles, and prose belong to Lauren Tan and the upstream contributors of `cursor/plugins/pstack`.

## Source code

The package manifest, `60` skills, `22` playbooks, `2` package agents, boundary extension, unit tests, `docs/harness/pi.md`, sync script, validation gate, and CI workflows live at [github.com/Fancazista/pstack-pi](https://github.com/Fancazista/pstack-pi). If you use Google Antigravity instead of Pi, see the companion write-up on [pstack-antigravity](/writing/pstack-antigravity/). Credits for the original `pstack` workflows go to Lauren Tan and [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack).
