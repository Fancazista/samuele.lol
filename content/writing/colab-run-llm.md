---
title: "Run Qwen4-35B-A3B on Google Colab for Free as an OpenAI API"
date: 2026-12-19
lastmod: 2026-12-19
description: "How colab-run-llm turns a Google Colab GPU into an authenticated OpenAI-compatible endpoint for 26B to 35B GGUF models using llama.cpp or Strata."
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

I built [colab-run-llm](https://github.com/Fancazista/colab-run-llm) because I was tired of two bad options. Running larger open-weight models on my local RTX 3060 Ti pushed VRAM to the limit, and renting cloud GPUs by the hour added up fast. Then I noticed the answer was already sitting inside my Google subscription. With the right wrapper, a Google Colab GPU can serve models like `Qwen4-35B-A3B` behind a private OpenAI-compatible endpoint with no extra rental bill.

On a Colab T4 Free runtime running `ista-daslab/qwen4-35b-a3b-gsq-rco` (`IQ2_S`), Strata generated about `48 tok/s` output and `llama-server` generated about `26 tok/s` output in one session each. That is fast enough to connect directly to coding clients like `pi`, Hermes Agent, DeepSeek Harness, or any OpenAI-compatible SDK.

## What breaks when you run LLMs on Colab naively

Starting `llama-server` inside a notebook cell takes five minutes. Keeping it usable for real agentic coding fails in four predictable ways.

- **Dropped connections during long prefills.** Cloudflare Quick Tunnel drops idle streams with `ECONNRESET` while the inference engine processes a large prompt.
- **Slow cold starts.** Loading multi-gigabyte GGUF shards through Google Drive FUSE bottlenecks startup, and fetching binaries, tunnel, and weights sequentially wastes minutes per session.
- **OOM crashes on free runtimes.** A T4 Free instance gives you `16 GB` VRAM and about `12.7 GB` system RAM. Guessing offload flags or loading a vision projector blindly kills the process.
- **Leaked session secrets.** Passing API keys on the command line or writing raw authorization headers into notebook logs exposes your endpoint.

## Architecture

`colab-run-llm` pairs one Colab notebook (`notebooks/colab_serve.ipynb`) with a small Python package. Every request enters through a Cloudflare Quick Tunnel, passes through a stdlib HTTP/SSE keepalive proxy on `127.0.0.1:18081`, and reaches either `llama-server` or Strata on `127.0.0.1:18080`.

```text
+----------------------------------+
|  Client (pi / Hermes / OpenAI)   |
+----------------+-----------------+
                 | HTTPS + Authorization: Bearer <API_KEY>
                 v
+----------------------------------+
|   Cloudflare Quick Tunnel        |
|   https://<slug>.trycloudflare   |
+----------------+-----------------+
                 | http://127.0.0.1:18081
                 v
+----------------------------------+
|   KeepaliveProxyServer           |
|   127.0.0.1:18081 (proxy.py)     |
|   - Immediate 200 SSE headers    |
|   - ": keepalive\n\n" every 15s  |
|   - Immediate upstream abort     |
|   - Connection: close            |
|   - Optional metrics & token cap |
+----------------+-----------------+
                 | http://127.0.0.1:18080
                 v
+----------------------------------+
|   Inference engine (ENGINE)      |
|   127.0.0.1:18080                |
|   - llama-server (server.py)     |
|     auth via LLAMA_API_KEY env   |
|   - or Strata (strata_engine.py) |
|     auth via STRATA_API_KEY env  |
|   - Auto-tuned YAML profile      |
+----------------------------------+
```

A watchdog cell checks the engine, proxy, and `cloudflared` every 15 seconds and restarts whichever process exits.

## Four engineering fixes that make it reliable

### Keepalive SSE proxy (`src/colab_llm/proxy.py`)

For streaming `POST /v1/chat/completions` and `POST /v1/completions` requests, the proxy validates the Bearer token, starts the upstream request on a background thread, and sends `HTTP/1.1 200` with `Content-Type: text/event-stream` immediately. If the engine is still in prefill after 15 seconds, the proxy writes `: keepalive\n\n` so Cloudflare does not drop the tunnel.

If the client disconnects mid-prefill or mid-stream, the proxy shuts down and closes the upstream TCP socket (`SHUT_RDWR` and `close()`). That makes the engine abort the active slot instead of wasting compute generating tokens nobody reads.

When `ENABLE_ANALYTICS = False`, the proxy skips JSON body parsing and line-by-line SSE inspection and forwards raw upstream bytes directly.

### Parallel cold startup (`src/colab_llm/storage.py`, `notebooks/colab_serve.ipynb`)

By default, weights download straight to Colab's local `/content` SSD with `HF_XET_HIGH_PERFORMANCE=1`, skipping Google Drive FUSE overhead. Cell 3 runs a 3-worker `ThreadPoolExecutor` that fetches the inference engine, fetches and pre-starts `cloudflared`, and downloads GGUF shards in parallel. Pre-starting `cloudflared` hides `trycloudflare.com` DNS propagation behind model download and load time.

### VRAM-calibrated YAML profiles (`profiles/<owner>/<model>.yaml`)

The repository ships 19 model profiles across 6 GPU tiers (`t4_16gb`, `v100_16gb`, `l4_24gb`, `a100_40gb`, `a100_80gb`, `h100_80gb`), each supporting `single` and `parallel` modes. Profiles are validated against `profiles/schema.json` and audited by `tests/test_profiles_audit.py` for explicit VRAM headroom margins (`2.0 GiB` free on T4, V100, and L4; `2.5 GiB` on A100 40 GB; `3.0 GiB` on 80 GB tiers).

At runtime, `src/colab_llm/autotune.py` computes lazy-mode, load-mode, CPU thread counts, batch sizes, and proportional `--cache-ram` from the attached GPU and RAM. On text or coding workloads, setting `ENABLE_VISION = False` skips `--mmproj` and reclaims roughly `0.8` to `1.5 GB` of RAM on a 12.7 GB T4 Free runtime.

### Environment-only auth and log redaction (`src/colab_llm/secrets_mgr.py`, `src/colab_llm/logging_mgr.py`)

Every session requires a Bearer API key, loaded from Colab Secrets (`LLM_API_KEY`) or generated with `secrets.token_urlsafe(32)`. The key is passed to the engine only through environment variables (`LLAMA_API_KEY` or `STRATA_API_KEY`), never as a CLI argument. Before writing logs, summaries, or `.zip` exports, `redact_text()` strips explicit session secrets and common token patterns.

## Choosing between `llama.cpp` and Strata

Set `ENGINE` in Cell 1. Both engines share downloads, proxy, tunnel, watchdog, logs, and client configuration.

| Engine | T4 Free speed (`IQ2_S`, one session) | Startup trade-off | Best for |
| :--- | :--- | :--- | :--- |
| `llama.cpp` (`llama-server`) | `≈26 tok/s` output | Fast startup | All 19 profiles, vision (`--mmproj`), control vectors |
| `strata` (`strata launch --no-tui`) | `≈48 tok/s` output | First launch prepares the model for several minutes, and the first long prompt warms the expert cache | Supported Qwen4 builds when raw generation speed matters most |

These T4 Free numbers come from one session each on `ista-daslab/qwen4-35b-a3b-gsq-rco` (`IQ2_S`). On runtimes under 32 GB RAM, the Strata launcher automatically adds `--set STRATA_RAM_KEEP_GIB`, `--set ple-io=mmap`, and `--set mmap-experts=on` so experts stay in the page cache instead of getting OOM-killed.

## Quick start

1. Open `notebooks/colab_serve.ipynb` from the [colab-run-llm repository](https://github.com/Fancazista/colab-run-llm) using its **Open In Colab** badge.
2. Pick a GPU runtime. Enable High-RAM on T4 or L4 when running larger Qwen4 profiles.
3. Choose a storage and telemetry preset in Cell 1.

| Preset | `USE_DRIVE` | `ENABLE_ANALYTICS` | `LOG_STORAGE` | Drive OAuth |
| :--- | :---: | :---: | :---: | :---: |
| Max speed, zero OAuth | `False` | `False` | ignored | No |
| Benchmark + Drive logs | `False` | `True` | `"drive"` | Yes |
| Benchmark + zip download | `False` | `True` | `"none"` | No |

4. Run Cell 0 through Cell 4, then start Cell 5 to keep the watchdog running.
5. Wire your local clients with the command Cell 4 prints:

```bash
uv run scripts/update_clients.py \
  --url "https://<your-tunnel>.trycloudflare.com" \
  --api-key "<YOUR_SESSION_API_KEY>" \
  --model "openuncensored/qwen4-35b-a3b" \
  --ctx 131072 \
  --profile "openuncensored/qwen4-35b-a3b" \
  --client all
```

`update_clients.py` writes atomic updates with `.bak` backups and `0600` permissions on POSIX.

## Limitations and fair use

This setup is built for personal experiments, coding sessions, and prototyping, not production hosting.

- **Colab limits apply.** "Free" here means using Colab Free T4 or compute units already included in a Google subscription you already pay for. Session timeouts, idle disconnects, and fair-use caps still apply.
- **Ephemeral URLs.** Cloudflare Quick Tunnel generates a new `trycloudflare.com` URL on each session restart, so you re-run `update_clients.py` when starting fresh.
- **Single-session benchmarks.** Treat the `≈48 tok/s` vs `≈26 tok/s` comparison as a directional measurement, not a controlled multi-run benchmark.
- **Strata compatibility.** Strata only accepts its pinned Qwen4 builds (Unsloth `UD-*` or ISTA-DASLab `GSQ-RCO-*`). Other quantizers stay on `llama.cpp`.

## Source code

The notebook, Python package, 19 GPU profiles, and tests are MIT-licensed at [github.com/Fancazista/colab-run-llm](https://github.com/Fancazista/colab-run-llm). If you run a different GPU tier or model profile, open an issue with your redacted summary so we can add measured numbers.
