# Anjamino — Handoff Brief (2026-12-18)

You are taking over development of **Anjamino (انجامینو)**, a Telegram toolbox bot
inspired by jellykit.site's 552 tools, built as one smart bot instead of hundreds
of buttons. Tagline: «بفرست، انجامش می‌دم.» ("Send it, I'll do it.")

Owner: Mohammad Arab (19, Asia/Tehran). Talk to him in casual Persian, like a
friend, short replies. Never overly formal. Playful teasing is welcome, never
insult family/honour (ناموسی). He delegates implementation decisions; build
first, ask only when a choice truly needs him.

## Live state
- Bot: @AnjaminoToolsBot, gateway live on Telegram Serverless revision 13.
- Mandatory membership gate for his channel @mamadeve (bot is channel admin;
  verified). Join banner photo + escalating playful nag messages on failed
  "I joined, check" taps. Do not remove this.
- Worker: Python pack (image/PDF/file/QR + ffmpeg video/audio + CSV data,
  ~37 tools) runs on the previous agent's VM with a 5-minute watchdog.
  Job queue in Serverless DB; worker claims via authenticated endpoint.
  IMPORTANT: if you take over, the worker must move too, or jobs will queue
  forever. The runner is `worker/runner.py`; it needs the shared worker secret
  (NOT in this package — Mohammad must provide it through a secure channel,
  or generate a new one and seed it into the Serverless `settings` table).
- Design language: deep teal #0B4F5C, amber #E39A2D sparingly, cream #F7F0DF.
  Chat UI: one idea per message, short lines, max one emoji per line, buttons
  two per row, menus edit the same message (never stack new menus), job cards
  show Persian tool title + progress bar + «کار N» in Persian digits (never
  `#N`, never weird job codes).

## Architecture
- `tgcloud/` — Serverless gateway (handlers/message, callback_query,
  inline_query; lib/ui, tools, membership; endpoints/worker; schema).
  Deploy = build manifest.json {manifest, changed_sources} and deploy with
  expected-revision. Serverless runtime: no npm, no btoa/atob (manual base64),
  answerCallbackQuery only ONCE per tap (second answer silently dies).
- `worker-pack1/` — processing engines, CLI contract:
  `python -m anjamino_worker run --job job.json --out-dir out`,
  result.json with Persian message_fa, stable error codes, no tracebacks.
- `worker/runner.py` — polls claim every 20s, chunked download (20 MB cap) /
  upload (50 MB cap), progress reports, deletes job dirs.
- `docs/` — BLUEPRINT, ROADMAP, DESIGN, BOTFATHER, WORKER-INTEGRATION.

## Rules learned the hard way
- Never present guessed numbers as estimates; progress/estimates from real work.
- User-facing errors: one plain Persian sentence + next step. Never tracebacks.
- If a file can't be compressed further, say so plainly, offer no options.
- Download once, reuse; clean temp files; assume hosts restart mid-job
  (stale-job reclaim exists); never promise always-on.
- Secrets never in code, chat, or memory. Bot token / Serverless CLI token /
  worker secret go through secure entry only.
- Test one real file end to end before calling anything done.

## Next steps (roadmap)
1. Keep worker alive wherever it runs; verify QR + photo + PDF end to end.
2. Parameter choices exist for key tools; add PDF split page ranges,
   watermark text prompt, trim start/duration prompts (awaiting-input state).
3. MTProto large-file path (2 GB) — needs bot token + api_id/api_hash securely.
4. Mini App studios (photo editor, PDF organizer) in teal/amber/cream.
5. Natural-language tool selection (registered tools only, validated params).
6. Coverage matrix vs Jellykit's 552 tools; explicit exclusions with reasons.

## First message to Mohammad
Confirm you read this brief, state the live revision and worker status you
verified yourself, and ask only for the one thing you need (worker secret /
hosting) if you cannot run the worker where you are.
