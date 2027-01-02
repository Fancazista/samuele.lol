---
title: "Porting pstack 1:1 to Google Antigravity"
date: 2026-12-24
lastmod: 2026-12-24
description: "How pstack-antigravity ports all 60 skills, 22 playbooks, and 2 agents from cursor/plugins to Google Antigravity with native tools, model routing, and CI gates."
tags:
  - antigravity
  - pstack
  - google-gemini
  - agent-workflows
  - open-source
repo: "https://github.com/Fancazista/pstack-antigravity"
repoName: "pstack-antigravity"
license: "https://opensource.org/licenses/MIT"
programmingLanguage: "TypeScript"
draft: false
---

[pstack-antigravity](https://github.com/Fancazista/pstack-antigravity) is an unofficial 1:1 port of Lauren Tan's ([`@poteto`](https://x.com/poteto)) [`pstack`](https://github.com/cursor/plugins/tree/main/pstack) plugin for Google Antigravity (`agy` CLI, App, IDE, and Python SDK). It is pinned to upstream `cursor/plugins` SHA `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1` (commit `02381b1` on `pstack-antigravity`, version `0.15.51-agy.1`) and ships under dual MIT attribution.

This port skips a fork with stale Cursor paths. It rebuilds each boundary for Antigravity and guards it with an automated validation gate. All `60` skills, `22` playbooks, and `2` native subagents install via `agy plugin install` and use `4,094` estimated tokens out of Antigravity's `20,000`-token startup budget.

## Why pstack matters beyond Cursor

Coding agents remove the barrier of reading an entire system before changing a line of it. In [Coding is dead, long live Coding](https://x.com/poteto/status/2103571281014861957) (September 25, 2026), Lauren Tan writes about the shift from hand-writing syntax to writing intent, constraints, and context. That shift moves where engineering effort lives.

Two ideas from her pstack series guide this port.

First, agents cannot replace review until they verify their own output. In [The Complete Guide to pstack Pt. 1](https://x.com/poteto/status/2094457600259842065) (August 31, 2026), she calls verification infrastructure:

> "The most critical skill to have in your toolbox is a high quality verification skill. This skill is so important to have and maintain that I think of it more like critical infrastructure rather than 'just' a skill. A good one will amplify the output of your whole team, including non-engineers."

She pairs that with the "Build the Lever" principle. Instead of pasting long prose instructions into every session, give the agent a small, reproducible CLI and a compact Feature Map inside the repository. The agent spends fewer tokens figuring out how to drive the app, and every contributor shares the same checks.

Second, strong models still fail when prompts skip context or let the agent run on the first unchallenged guess. In [The Complete Guide to pstack Pt. 2](https://x.com/poteto/status/2097732320606507506) (September 9, 2026), she describes the two recurring failure modes she observes when supervising agents across a codebase that produced over `2,000` PRs a month (`2,462` in her August screenshot):

> "They are unable to fully understand your intent because they're under/poorly specified."
> "They don't have enough context on how to do the work correctly."

Her answer is to avoid bloated abstract plans and instead prototype with real code, ask the agent to restate the problem in plain words, and separate research (`/how` and `/why`) from architecture (`/architect`). In [Automate Anything with Grok Bot](https://x.com/poteto/status/2123159537016533493) (November 18, 2026), she breaks automation down into two simple parts. A goal defines what you want at the end, and a process defines the repeatable steps to reach it.

That framing translates straight into Google Antigravity. Antigravity already provides background subagents, isolated branch workspaces, lifecycle hooks, scheduled tasks, a sandboxed browser subagent, and strict plugin validation. The job of `pstack-antigravity` is to map every upstream concept onto those native pieces without leftover Cursor assumptions.

## What got ported (and what was deferred)

![How pstack-antigravity ports and validates upstream cursor/plugins](01_architecture_port.png "Architecture of the upstream pin, sync script, Antigravity package, and CI validation gate.")

*Sources: `Fancazista/pstack-antigravity` at commit `02381b1`, `UPSTREAM.json`, `scripts/sync-upstream.ts`, `scripts/validate.ts`, and `bun run scripts/validate.ts` output.*

The repository preserves upstream behavior where it fits Antigravity and isolates everything that belongs strictly to Cursor.

- **`60` skills under `skills/`.** Includes `24` standalone `principle-*` skills and `36` workflow and utility skills such as `/poteto-mode`, `/setup-pstack`, `/architect`, `/arena`, `/swarm`, `/interrogate`, `/how`, `/why`, `/recall`, `/tdd`, `/statechart`, `/technical-writing`, and `/unslop`.
- **`59` skills marked `disable-model-invocation: true`.** Antigravity supports this flag natively. Only `setup-pstack` is auto-invokable. That keeps idle prompt routing predictable.
- **`22` playbooks under `skills/poteto-mode/playbooks/`.** Reference workflows loaded conditionally when `/poteto-mode` matches a task (`investigation`, `bug-fix`, `perf-issue`, `hillclimb`, `runtime-forensics`, `trace-forensics`, `feature`, `refactoring`, `prototype`, `visual-parity`, `authoring-a-skill`, `eval`, `babysit`, `shipping`, `autonomous-run`, `autopilot-full`, `autopilot-stack`, `session-pickup`, `pause-safely`, `multi-phase-plan`, `worktree-cleanup`, and `opening-a-pr`).
- **`2` native subagents under `agents/`.** Both `poteto-agent.md` and `comment-sicko.md` use Antigravity agent frontmatter (`subagent: true`, `mainAgent: false`, explicit `model` tier, and exact native `tools` lists). `poteto-agent` reads `poteto-mode/SKILL.md` in full before starting any delegated work so rules do not drift.
- **Deferred Cursor-only automation pack.** Upstream `automations/benny/` relies on Cursor Automations, Slack webhook triggers, and `.cursor/automations/benny/` discovery. It is archived untouched under `experimental/benny/` with an `ANTIGRAVITY_STATUS.md` sketch that maps a rebuild onto Antigravity Sidecars plus `agentapi` or `antigravity-sdk-python`.
- **Untouched upstream reference.** `docs/harness/claude-code.md` is kept byte-for-byte intact so future sync diffs stay clean.
- **Provenance and weekly sync.** `UPSTREAM.json` pins the upstream SHA (`3f7f415`), declares `keepUntouched` and `deferredPaths`, and lists all `59` skills whose `disable-model-invocation` flag must stay enabled. `scripts/sync-upstream.ts` performs a sparse clone of `cursor/plugins` and reports added, diverged, and local-only files. A weekly GitHub Actions workflow (`.github/workflows/sync-upstream.yml`) keeps drift visible without auto-overwriting Antigravity-native code.

## Exact 1:1 mapping to Antigravity tools and paths

Each tool name, flag, and path in the plugin maps to a documented Antigravity equivalent.

### Tool mapping

| Upstream (`pstack` on Cursor) | Antigravity native equivalent | Porting note |
| :--- | :--- | :--- |
| `Task` tool | `invoke_subagent` | Always runs asynchronously in the background. Drops `run_in_background` and `environment`. |
| `subagent_type: "generalPurpose"` | `TypeName: "self"` | Inherits full toolset, rules, and MCP access. |
| `readonly: true` | `TypeName: "research"` | Read-only sandbox for codebase and file exploration. |
| `poteto-agent`, `comment-sicko` | `TypeName: "poteto-agent"`, `TypeName: "comment-sicko"` | Shipped in `agents/*.md` with native frontmatter. |
| Git worktree / isolated worker | `Workspace: "share"` or `"branch"` | `"inherit"` (default) shares the parent workspace. |
| `AskQuestion` | `ask_question` | Structured multiple-choice prompts. |
| `TodoWrite` / todolist tool | `update_steps` | Live step checklist shown to the user. |
| `StrReplace` / file edits | `edit_file`, `write_file`, `read_file` | Exact text edits with full-path links. |
| `Shell` | `run_command` | PowerShell 5.1 on Windows, POSIX shell on Unix. |
| `Grep`, `Glob` | `git grep` (in Git repos) or shell search | Prefer bounded `git grep -l` or `-c`. |
| `/loop` | `schedule` tool / `/schedule` | One-shot timers or recurring cron jobs. |
| `disable-model-invocation: true` | `disable-model-invocation: true` | Preserved on all `59` upstream skills that declare it. |
| `paths: ["**/*.ts", "**/*.tsx"]` | Directory/always-on rules (`AGENTS.md` / `GEMINI.md`) | Antigravity skill frontmatter does not scope activation by glob. |

### Config, plugin, and transcript paths

| Concept | Cursor path | Antigravity path |
| :--- | :--- | :--- |
| Project skills | `.cursor/skills/<name>/SKILL.md` | `.agents/skills/<name>/SKILL.md` |
| Global skills | `~/.cursor/skills/<name>/SKILL.md` | `~/.gemini/config/skills/<name>/SKILL.md` |
| Global plugins | `~/.cursor/plugins/` | `~/.gemini/config/plugins/` |
| Project plugin config | `.cursor/settings.json` | `.agents/plugins.json` |
| Plugin manifest | `.cursor-plugin/plugin.json` | `plugin.json` (root) |
| Lifecycle hooks | `.cursor/hooks.json` | `hooks.json` (at plugin root, not `hooks/hooks.json`) |
| Model routing rule | `~/.cursor/rules/pstack-models.mdc` | `~/.gemini/config/rules/pstack-models.md` |
| App transcripts | `~/.cursor/projects/<slug>/agent-transcripts/` | `~/.gemini/antigravity/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` |
| CLI transcripts | n/a | `~/.gemini/antigravity-cli/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` |
| IDE transcripts | n/a | `~/.gemini/antigravity-ide/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` |

## Two-layer model routing across Google and partner models

Hardcoding Cursor slugs like `claude-opus-*` or plan-gated Gemini model names inside shared `SKILL.md` files breaks the plugin for anyone on a different tier. The port solves this with two layers.

![Two-layer model routing keeps defaults portable across Antigravity plans](02_model_routing_layers.png "Layer 1 keeps shared skills on universal tier aliases. Layer 2 resolves concrete models per plan via /setup-pstack.")

*Sources: `docs/harness/antigravity.md` and `skills/setup-pstack/SKILL.md` verified against [antigravity.google/docs/models.md](https://antigravity.google/docs/models.md) on 2026-12-24.*

1. **Layer 1 (plugin defaults).** Every shared skill and agent sticks to universal `invoke_subagent` tier aliases (`pro`, `inherit`, `flash`, and `flash_lite`). The plugin runs on every plan with zero unknown-model errors.
2. **Layer 2 (`/setup-pstack` override).** When you run `/setup-pstack`, it inspects the live `Model` enum available in your session, asks you for a reasoning budget (`large`, `medium`, or `small`), and writes `~/.gemini/config/rules/pstack-models.md` as an always-on plain Markdown rule.

| Plan tier detected | Code and judgment (`large`) | Swarm workers (`large`) | Review panel (`arena` / `interrogate`) | Cross-judge pool |
| :--- | :--- | :--- | :--- | :--- |
| Paid Pro, Ultra, Enterprise with partner Claude | `Gemini Neon (XHigh)` | `Gemini Hydrogen (High)` | `Claude Opus 5.5 (thinking)`, `Gemini Neon (High)`, `Gemini Carbon (High)` | `Claude Opus 5.5 (thinking)`, `Gemini Carbon (High)` |
| Paid Pro, Ultra, Enterprise (Gemini-only or BYOK) | `Gemini Neon (XHigh)` | `Gemini Hydrogen (High)` | `Gemini Helium (High)`, `Gemini Neon (High)`, `Gemini Carbon (High)` | `Gemini Carbon (High)`, `Gemini Neon (XHigh)` |
| Free, AI Plus, or Trial | `Gemini Helium (XHigh)` | `Gemini Hydrogen (High)` | `Gemini Hydrogen (High)`, `Gemini Helium (High)` | `Gemini Helium (XHigh)`, `Gemini Hydrogen (XHigh)` |
| Universal alias fallback | `pro` | `inherit` | `flash`, `inherit`, `pro` | `pro`, `inherit` |

Stepping down to `medium` lowers each thinking level by one notch (`XHigh` to `High`, `High` to `Medium`). Stepping down to `small` lowers it by two notches. When partner Claude models are enabled on a non-trial Pro, Ultra, or Enterprise plan, `arena` and `interrogate` get true cross-vendor judging inside Antigravity.

## Mapping optional workflows to the Google ecosystem

Upstream `pstack` references several external tools for UI checks, media generation, eval scripts, and bots. `docs/harness/antigravity.md` maps each one to a Google-native option and notes when a simpler built-in wins.

| Workflow need | Google-native option | When to prefer the simpler built-in |
| :--- | :--- | :--- |
| UI verification and visual parity | `browser` subagent and [`chrome-devtools-mcp`](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Backend and CLI tasks use `run_command` |
| UI design systems and tokens | Stitch ([`stitch-skills`](https://github.com/google-labs-code/stitch-skills), [`stitch-sdk`](https://github.com/google-labs-code/stitch-sdk)) and [`design.md`](https://github.com/google-labs-code/design.md) | Existing repos already using their own component system |
| Media, slides, and TTS (`ketchup-video`) | Nano Banana (`image-generator`), [`gemini-api-cli`](https://github.com/google-gemini/gemini-api-cli), and [`python-genai`](https://github.com/googleapis/python-genai) | Text and Mermaid summaries |
| Eval scripts calling Gemini directly | [`gemini-api-cli`](https://github.com/google-gemini/gemini-api-cli), [`gemini-cli`](https://github.com/google-gemini/gemini-cli), [`gemini-skills`](https://github.com/google-gemini/gemini-skills), and [`demolab`](https://github.com/google-gemini/demolab) | In-session subagent runs via `invoke_subagent` |
| Remote GPU and TPU benchmarks | [`google-colab-cli`](https://github.com/googlecolab/google-colab-cli) | Local CPU benchmarks |
| Event-driven bots and webhooks | Antigravity Sidecars with `agentapi` or `antigravity-sdk-python` | Periodic checks use `/schedule` |
| PR checks and review triage | [`gh` CLI](https://github.com/cli/cli) or GitHub MCP with Gemini Code Assist | Local checks via project verification skills |

## Measured context footprint and CI validation gate

Shipping `60` skills in a single plugin sounds heavy until you measure the startup description footprint. Antigravity loads only skill names and descriptions at startup and enforces a `20,000`-token aggregate budget.

![pstack-antigravity uses 20.5% of Antigravity's 20,000-token context budget](03_token_footprint.png "Measured startup token footprint and component breakdown from scripts/validate.ts.")

*Sources: `bun run scripts/validate.ts` executed on `Fancazista/pstack-antigravity` commit `02381b1` (`[validate] skills=60 agents=2 dmi=59/59 estTokens=4094/20000`).*

`scripts/validate.ts` runs locally and on every pull request in `.github/workflows/validate.yml`. It fails the build if any of these checks break:

- **Frontmatter and `disable-model-invocation` preservation.** Parses every `SKILL.md` and `agents/*.md` file and checks that all `59` skills listed in `UPSTREAM.json` keep `disable-model-invocation: true`.
- **Per-file and budget caps.** Rejects any skill or agent file over `24,000` bytes or `800` lines, and rejects any change that pushes estimated description footprint over `20,000` tokens.
- **Cursor bleed scan.** Blocks accidental `.cursor/` paths, `.cursor-plugin` references, Cursor Claude or Fable slugs, `generalPurpose`, `subagent_type`, `environment: "cloud"`, `alwaysApply: true` frontmatter, and `cursor-team-kit` dependencies outside an explicit allowlist.
- **Local OS path leak scan.** Runs across every text file (excluding `scripts/validate.ts` itself) to stop hardcoded user directories or `AppData` paths from leaking into commits.
- **Markdown and YAML sanity checks.** Catches literal double-escaped quotes inside parsed descriptions, unbalanced inline backtick spans outside fenced code blocks, and stray `node_modules/` directories.
- **Strict CLI validation.** Runs `agy plugin validate . --strict --json` whenever the `agy` CLI is available on `PATH`.

During PR #1 (`02381b1`), running the full validation workflow on Linux CI caught a Windows-to-Linux portability bug. Six shebang scripts (including `skills/statechart/scripts/statechart`, `skills/poteto-mode/scripts/watch-pr/watch-pr`, and `skills/show-me-your-work/scripts/log.sh`) had lost executable mode `100755`, and `skills/statechart/scripts/run.ts` only invoked TypeScript via `process.execPath` on one platform path. Fixing both brought the `statechart` test suite to green (`Validate Plugin` passed in `1m 48s`).

## Installing and using it

Install the plugin directly from GitHub with the Antigravity CLI:

```bash
agy plugin install https://github.com/Fancazista/pstack-antigravity
```

If you want to run the validation gate locally or modify the port first, clone it and validate before installing:

```bash
git clone https://github.com/Fancazista/pstack-antigravity.git
cd pstack-antigravity
bun run scripts/validate.ts
agy plugin install .
```

After installation, open a fresh Antigravity session and run `/setup-pstack` to write `~/.gemini/config/rules/pstack-models.md` for your plan and quota budget. From there, invoke `/poteto-mode` at the start of any task that needs structured reproduction, prototyping, or verification.

## Known gaps and tradeoffs

- **No glob-scoped skill activation yet.** Antigravity skill frontmatter does not support Cursor's `paths: ["**/*.ts", "**/*.tsx"]` filter. `typescript-best-practices` documents this gap and relies on explicit invocation or directory-scoped `AGENTS.md` / `GEMINI.md` rules instead.
- **Benny is deferred.** Event-driven Slack triage requires building an Antigravity Sidecar listener instead of copying Cursor Automations configs.
- **Cross-vendor judging depends on plan tier.** Free, AI Plus, and BYOK sessions only see the Gemini family in `invoke_subagent`. `/setup-pstack` prints when judging runs within Gemini instead of across vendors.
- **Upstream sync is review-gated.** `scripts/sync-upstream.ts` computes the diff report against `cursor/plugins` `main`, but applying upstream updates stays manual so Antigravity-native mappings are never overwritten silently.

## Source code

The plugin manifest, `60` skills, `22` playbooks, `2` agents, harness docs, sync script, validation gate, and CI workflows live at [github.com/Fancazista/pstack-antigravity](https://github.com/Fancazista/pstack-antigravity). If you use the Pi coding agent instead of Antigravity, see the companion write-up on [pstack-pi](/writing/pstack-pi/). Credits for the original skills, principles, and playbooks go to Lauren Tan and the upstream contributors of [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack).
