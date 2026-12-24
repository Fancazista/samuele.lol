---
title: "Run Qwen4-35B-A3B on Free Colab T4: OpenAI & Anthropic API"
date: 2026-12-19
lastmod: 2026-12-19
description: "Serve Qwen4-35B-A3B and MedGemma on a free Google Colab T4 via OpenAI and Anthropic /v1/messages APIs. Exact benchmarks, proxy design, and client setup."
tags:
  - llm
  - google-colab
  - llama-cpp
  - strata
  - open-source
repo: "https://github.com/Fancazista/colab-run-llm"
repoName: "colab-run-llm"
license: "https://opensource.org/licenses/MIT"
programmingLanguage: "Python"
draft: false
---

[colab-run-llm](https://github.com/Fancazista/colab-run-llm) turns a Google Colab GPU into a private OpenAI- and Anthropic-compatible HTTPS endpoint for 26B to 35B GGUF models. On a free-tier Colab `Tesla T4` with `12.67 GiB` RAM and no Drive OAuth, `ista-daslab/qwen4-35b-a3b-gsq-rco` (`IQ2_S`, `131072` context) decoded at `40.5 tok/s` on [Strata](https://github.com/Niko1221/Strata) with `75.8%` MTP draft acceptance. On the same hardware, `unsloth/medgemma-2-e4b-it` (`UD-Q8_K_XL`, `131072` context) decoded at `32.21 tok/s` on [`llama.cpp`](https://github.com/ggml-org/llama.cpp).

Both engines expose OpenAI `/v1/chat/completions` and Anthropic `/v1/messages` natively behind a local keepalive proxy and a Cloudflare Quick Tunnel. One command wires Claude Code, `pi`, Hermes Agent, and DeepSeek Harness to the live endpoint. All details below match commit `8f44029` of the repository.

## Why naive Colab LLM serving breaks

Launching `llama-server` in a notebook cell takes minutes. Keeping it alive for coding agents fails in four concrete ways.

- **Idle stream disconnects.** Cloudflare Quick Tunnel drops connections with `ECONNRESET` during long prompt prefills while the GPU produces no bytes.
- **Slow Google Drive FUSE loading.** Reading multi-gigabyte GGUF shards over Drive FUSE bottlenecks startup, and fetching engine binaries, tunnel binaries, and weights sequentially wastes minutes every session.
- **OOM crashes on free T4 runtimes.** A free Colab T4 provides `12.67 GiB` system RAM (`1` physical core, `2` logical threads on an Intel Xeon at `2.00 GHz`) and `14913 MiB` usable VRAM reported by `nvidia-smi`. Guessing offload flags or loading an unused vision projector kills the process.
- **Client friction and leaked keys.** Local coding tools expect either OpenAI or Anthropic Messages APIs. Passing session keys as CLI flags exposes them in process lists and notebook logs.

## How colab-run-llm solves it

`notebooks/colab_serve.ipynb` orchestrates a small Python package under `src/colab_llm/`. Incoming requests hit a Cloudflare Quick Tunnel, pass through a stdlib HTTP/SSE keepalive proxy on `127.0.0.1:18081`, and reach either `llama-server` or headless Strata on `127.0.0.1:18080`.

```text
+--------------------------------------------+
| Client (Claude Code / pi / Hermes / dsh)   |
+---------------------+----------------------+
                      | HTTPS + Bearer <API_KEY>
                      v
+--------------------------------------------+
| Cloudflare Quick Tunnel                    |
| https://<slug>.trycloudflare.com           |
+---------------------+----------------------+
                      | http://127.0.0.1:18081
                      v
+--------------------------------------------+
| KeepaliveProxyServer (proxy.py)            |
| - Immediate 200 text/event-stream headers  |
| - ": keepalive\n\n" every 15s              |
| - Upstream socket abort on disconnect      |
| - OpenAI + Anthropic /v1/messages SSE      |
+---------------------+----------------------+
                      | http://127.0.0.1:18080
                      v
+--------------------------------------------+
| Inference engine (ENGINE)                  |
| - llama-server (LLAMA_API_KEY env)         |
| - or Strata (STRATA_API_KEY env)           |
| - Auto-tuned YAML profile (19 models)      |
+--------------------------------------------+
```

### Keepalive SSE proxy (`src/colab_llm/proxy.py`)

For streaming `POST /v1/chat/completions`, `POST /v1/completions`, and Anthropic `POST /v1/messages` requests, `KeepaliveProxyServer` validates the Bearer token, starts the upstream call on a background thread, and sends `HTTP/1.1 200` with `Content-Type: text/event-stream` immediately. If the engine is still in prefill after `15 s` (`keepalive_interval_s=15.0`), the proxy writes `: keepalive\n\n` so Cloudflare does not drop the idle stream.

It never injects `stream_options.include_usage` into `/v1/messages` requests. Non-streaming transparent routes (`_handle_transparent`, including `GET /v1/models`) rely on the upstream engine for auth.

If the client disconnects mid-prefill or mid-stream, the proxy shuts down and closes the upstream TCP socket (`SHUT_RDWR` and `close()`). The engine then aborts the active slot instead of generating unread tokens. When `ENABLE_ANALYTICS = False`, the proxy skips JSON parsing and line-by-line SSE inspection and forwards raw bytes. An optional `MAX_INPUT_TOKENS` guard returns HTTP `413` for oversized prompts before they reach the GPU.

### Parallel local-SSD cold startup (`src/colab_llm/storage.py`, `src/colab_llm/binaries.py`)

By default, `USE_DRIVE = False` downloads weights directly to Colab's local `/content` SSD with `HF_XET_HIGH_PERFORMANCE=1`. That skips Google Drive FUSE overhead and Drive OAuth. Cell 3 runs a 3-worker `ThreadPoolExecutor` that resolves the engine binary, downloads and pre-starts `cloudflared`, and fetches GGUF shards in parallel. Pre-starting `cloudflared` overlaps `trycloudflare.com` DNS propagation with model download and loading.

For `llama.cpp`, `binaries.py` checks Drive cache first, then fetches the official Ubuntu CUDA 12.8 precompiled release (`DEFAULT_LLAMA_RELEASE_TAG = "b13023"` fallback) plus `cudart`, and only falls back to a CMake source build targeting `sm_XX` if needed. On PTX-JIT architectures (`sm_75` T4, `sm_80` A100, `sm_90` H100), `server.py` enables warmup and caches cubins under `CUDA_CACHE_PATH` (up to `2 GiB`).

### DoH-pinned tunnel auth verification (`src/colab_llm/tunnel.py`)

Fresh `trycloudflare.com` hostnames sometimes fail local DNS resolution while propagation settles. `_default_tunnel_http_get()` tries standard HTTPS first. On status `0`, it resolves the IPv4 `A` record through Cloudflare DoH (`https://1.1.1.1/dns-query`) and opens a `_PinnedHTTPSConnection` with SNI.

`verify_tunnel_auth()` polls `/v1/models` and passes only when unauthenticated requests return `401` and Bearer-authenticated requests return `200`. A `SessionWatchdog` checks the engine, proxy, and `cloudflared` every `15 s` and restarts whichever process exits.

### Runtime auto-tuning and dual backends (`autotune.py`, `server.py`, `strata_engine.py`)

The repository ships 19 YAML profiles under `profiles/<owner>/<model>.yaml` across 6 GPU tiers (`t4_16gb`, `v100_16gb`, `l4_24gb`, `a100_40gb`, `a100_80gb`, `h100_80gb`). Every profile is validated against `profiles/schema.json` and audited by `tests/test_profiles_audit.py` for explicit VRAM headroom margins (`2.0 GiB` on T4, V100, and L4; `2.5 GiB` on A100 40 GB; `3.0 GiB` on 80 GB tiers).

At runtime, `compute_autotune_decision()` derives deterministic flags from detected RAM and VRAM:

- Sets `--lazy-mode` to `off` when `use_no_mmap` is true or available RAM exceeds `ple_size_gb + 6.0 GiB`, and `on` otherwise (only when `ple_size_gb > 0`).
- Sets `--load-mode` to `none` for `use_no_mmap` or CPU offload without `lazy_mode=on`, `mmap` when `lazy_mode=on`, and omits it otherwise.
- Sets `--cache-ram` to `0` when available RAM is unknown or under `20.0 GiB`, which covers free Colab T4. High-RAM runtimes scale to `4096`, `8192`, or `16384` MiB.
- Matches threads (`-t`, `-tb`) to `physical_cores`. Defaults batch sizes to `-b 2048 -ub 512` below `22000 MiB` VRAM and `-b 4096 -ub 1024` at or above it.
- Skips `--mmproj` when `ENABLE_VISION = False`, saving roughly `0.8` to `1.5 GB` of RAM.

Switching `ENGINE` in Cell 1 chooses between `llama.cpp` and headless [Strata](https://github.com/Niko1221/Strata). `llama.cpp` is the default and supports all 19 profiles, vision, and control vectors. Strata runs `strata launch --no-tui` on pinned Qwen4 and Inkling builds. On runtimes under `32 GB` RAM, `strata_engine.py` adds `--set STRATA_RAM_KEEP_GIB=<5..8>` and `--set ple-io=mmap`, plus `--set mmap-experts=on` for non-`.strata` GGUF packs. Both engines receive API keys exclusively through environment variables (`LLAMA_API_KEY` or `STRATA_API_KEY`), never CLI arguments.

## Measured free Colab T4 benchmarks

Both runs below were recorded with `scripts/bench_colab.py` on a free-tier Colab `Tesla T4` (`15360 MiB` nominal, `14913 MiB` reported in `nvidia-smi` snapshots, `sm_75`, driver `580.82.07`, `12.67 GiB` system RAM, `235.68 GiB` `/content` disk, `with_proxy: false`, direct loopback `127.0.0.1:18080`, `2048` output tokens, no `HF_TOKEN`, no Drive OAuth). Numbers are exact values from the raw benchmark JSONs.

| Metric | `ista-daslab/qwen4-35b-a3b-gsq-rco` | `unsloth/medgemma-2-e4b-it` |
| :--- | :--- | :--- |
| Engine | `strata` (`0.1.84`) | `llama.cpp` |
| Quant / Context | `IQ2_S` / `131072` (`int8` KV) | `UD-Q8_K_XL` / `131072` |
| Prompt | Voxel Pagoda (`91` tok) | `preset:medical` (`142` tok) |
| Decode speed | **`40.5 tok/s`** | **`32.21 tok/s`** |
| Prompt eval speed | `41.2 tok/s` (`2209.6 ms`) | `1.81 tok/s` (`78455.62 ms`) |
| TTFT | `2.33 s` (`2332.82 ms`) | `78.59 s` (`78593.82 ms`) |
| Request duration | `52.77 s` (`52767.51 ms`) | `142.02 s` (`142015.86 ms`) |
| MTP acceptance | `75.8%` (`797 / 1051` drafts) | n/a (`0` drafts) |
| VRAM after bench | `14319 / 14913 MiB` (`594 MiB` free) | `9119 / 14913 MiB` (`5794 MiB` free) |
| RAM after bench | `5.90 / 12.67 GiB` (`46.57%`) | `3.10 / 12.67 GiB` (`24.47%`) |
| Disk used | `48.25 GiB` | `11.39 GiB` |
| Binary resolve | `6.9 s` | `50.6 s` |
| Model download | `466.16 s` | `115.06 s` |
| Server ready | `501.01 s` | `157.99 s` |
| Total cold run | `1052.48 s` (`17m 32s`) | `490.26 s` (`8m 10s`) |

### What these numbers show

- **Cold start and decode speed.** Strata spent `17m 32s` total from VM boot through the benchmark request, dominated by unauthenticated model download (`466.16 s`) and first-launch pack preparation inside `server_ready_s` (`501.01 s`). Once ready, it decoded `2048` tokens in `50121.4 ms` (`40.5 tok/s`). `llama.cpp` reached ready state in `157.99 s` (`157.703 s` model load time) and decoded `2048` tokens in `63548.15 ms` (`32.21 tok/s`; engine average `32.228 tok/s`).
- **MTP acceptance drives Qwen4 speed.** On Strata, `9725` of `10240` expert slots (`9104 MiB`) stayed resident in VRAM with a `99.8%` cache hit rate (`0.998`) and `0.0` PCIe share on the benchmark request (`1384.9 MB` read from file). Multi-token prediction accepted `797` of `1051` offered drafts (`75.83%`, rounded to `75.8%`).
- **Tight VRAM headroom on Qwen4.** Qwen4 on Strata left `594 MiB` free after the `2048`-token run (`96.02%` used; GPU at `99%` utilization, `74 C`, `46.27 W` draw). That leaves minimal room for extra GPU buffers beyond the configured profile. MedGemma kept `5794 MiB` free (`61.15%` used, `81 C`, `44.01 W` draw, `3.33 GiB` server RSS).
- **First-prompt `sm_75` PTX JIT spike on MedGemma.** MedGemma's `78593.82 ms` (`78.6 s`) TTFT and `1.81 tok/s` prompt eval reflect first-prompt `sm_75` PTX JIT compilation on the `Tesla T4`, not steady-state prefill throughput. Subsequent prompts hit cached kernels in `CUDA_CACHE_PATH`.

### Reproducing the benchmarks

`scripts/bench_colab.py` validates profiles locally and runs one-shot VMs via the official [`google-colab-cli`](https://github.com/googlecolab/google-colab-cli) without starting `cloudflared` or leaving VMs running. Install the optional CLI (`uv tool install google-colab-cli`), authenticate with OAuth2 or ADC, and run:

```bash
uv run scripts/bench_colab.py --profile ista-daslab/qwen4-35b-a3b-gsq-rco --gpu T4 --engine strata --out results/t4-qwen4-strata.json
uv run scripts/bench_colab.py --profile unsloth/medgemma-2-e4b-it --gpu T4 --engine llama.cpp --prompt-preset medical --out results/t4-medgemma.json
```

Use `--dry-run` to validate profile schema, GPU allowlist, and Strata compatibility locally before allocating a VM.

## One-command setup for coding clients

Cell 4 prints a ready-to-paste `scripts/update_clients.py` invocation using the live tunnel URL and session key:

```bash
uv run scripts/update_clients.py \
  --url "https://<your-tunnel>.trycloudflare.com" \
  --api-key "<YOUR_SESSION_API_KEY>" \
  --model "ista-daslab/qwen4-35b-a3b-gsq-rco" \
  --ctx 131072 \
  --client all
```

`--client all` writes atomic updates with `.bak` backups and `0600` permissions on POSIX for all four clients:

- **Claude Code (`--client claude`).** Updates `~/.claude/settings.json` and preserves unrelated keys and `env` entries. Sets `ANTHROPIC_BASE_URL` to the tunnel root without `/v1` or a trailing slash because the Anthropic SDK appends `/v1/messages` automatically. `normalize_anthropic_base_url()` enforces this rule. Sets `ANTHROPIC_AUTH_TOKEN` (sends `Authorization: Bearer <key>`, not `ANTHROPIC_API_KEY`) and default model env vars. If you previously logged into an Anthropic subscription, run `/logout` inside Claude Code so it uses `ANTHROPIC_AUTH_TOKEN`.
- **`pi` (`--client pi`).** Updates `~/.pi/agent/models.json` under `providers.colab-llm` with `llama-server` compatibility flags, reasoning level maps, vision input tags when `--profile` declares `mmproj`, and `maxTokens`.
- **Hermes Agent (`--client hermes`).** Updates the 5 managed keys (`default`, `provider`, `base_url`, `api_key`, `context_length`) under `model:` in `~/.hermes/config.yaml` and warns if `context_length < 64000`.
- **DeepSeek Harness (`--client dsh`).** Updates `~/.dsh/.credentials.yaml` and `~/.dsh/profiles/{web,desktop}/cordis.patch.yml`, preserving other providers and `!!js` tags, with a default `900_000 ms` stream idle timeout.

To use any OpenAI-compatible SDK directly, set `base_url` to `https://<your-tunnel>.trycloudflare.com/v1`, `api_key` to your session key, and `model` to the alias printed in Cell 4.

## Honest tradeoffs and unverified areas

- **First-launch Strata pack prep is slow.** Strata writes its prepared pack to `/content/strata-data` (up to twice the shard size), which pushes disk usage to `48.25 GiB` on Qwen4.
- **Unauthenticated HF download times.** Both runs downloaded without `HF_TOKEN`. Adding `HF_TOKEN` in Colab Secrets speeds up gated or throttled downloads.
- **Single-run, direct-loopback baselines.** Each JSON records one run (`n=1`) with `with_proxy: false`. Treat these values as single-run baselines.
- **No L4, A100, or H100 benchmark JSONs yet.** All 19 profiles cover 6 GPU tiers structurally and pass schema and headroom tests, but only free `Tesla T4` JSONs exist so far.
- **Strata compatibility limits.** Strata accepts only pinned Qwen4 and Inkling builds (`UD-*` or `GSQ-RCO-*`). Other quantizers and control vectors stay on `llama.cpp`.
- **Ephemeral URLs and Colab terms.** Quick Tunnel assigns a new `trycloudflare.com` URL on restart, so you must re-run `update_clients.py`. Google Colab session limits, idle disconnects, and fair-use caps under the [Google Colab Terms of Service](https://research.google.com/colaboratory/faq.html) still apply.

## Source code and quick launch

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Fancazista/colab-run-llm/blob/main/notebooks/colab_serve.ipynb)

The notebook, Python package, 19 GPU profiles, benchmark CLI, and test suite are MIT-licensed at [github.com/Fancazista/colab-run-llm](https://github.com/Fancazista/colab-run-llm). If you run `scripts/bench_colab.py` on an L4, A100, or H100, open an issue or PR with your redacted JSON output. Star the repository on GitHub if it helps you.
