# Anjamino — Complete Agent Handoff (v1.0.0-beta.1)

> Read this first. Then `docs/SESSION-HANDOFF.md` (chronological history),
> `docs/COVERAGE.md` (552-row tool matrix), `astra-rebuild/extracted/EXTRACTION-STATUS.md`.

## 1. Product
- **Anjamino | انجامینو** — tagline «بفرست، انجامش می‌دم.»
- Persian-first smart toolbox in Telegram: `@AnjaminoToolsBot`
- Mini App: https://anjamino.pages.dev/ (Cloudflare Pages)
- Inspired by jellykit.site tool coverage; independent brand/architecture/UI copy-exact where directed.
- Catalog: 552 tools, 12 categories. Bot coverage: **513 implemented**
  (229 instant gateway + 113 worker engines, overlaps in routing),
  15 Mini-App-only, 13 excluded with reason, 11 secure-local-only, 0 pending.
- Mandatory membership: channel `@mamadeve` (bot is admin; gate fail-open on API error).

## 2. Current state — DO NOT RESTART
- **Maintenance ON since 2026-12-19 21:25 Asia/Tehran** (owner order).
- Gateway **rev48**: every message/callback/inline gets only update photo +
  «🛠 ربات داره آپدیت می‌شه رفیق، یه کم دیگه برگرد» (`tgcloud/lib/maintenance.js`, `MAINTENANCE=true`).
- VM worker stopped, watchdog disabled. Mini App temporarily public (guest
  outside Telegram) for testing; re-lock via `PUBLIC_ACCESS` flag in miniapp.
- Restore only on owner order: `MAINTENANCE=false`, redeploy gateway,
  restart worker, re-enable watchdog, test every button end-to-end.

## 3. Architecture
```
User ─ Telegram ─ Gateway (tgcloud Serverless, tgcloud/)
                     │  menus, membership, search, 229 instant tools,
                     │  job queue, favorites/history, bridge endpoint
                     ├─ DB tables: users inputs jobs favorites settings upload_chunks
                     └─ Worker endpoint (secret-auth, chunked transfer)
VM Worker (worker/runner.py) ─ claim/poll ─ worker-pack1 engines (113)
                     │  Pillow/PyMuPDF/ffmpeg; MTProto >20MB in, >50MB out (≤2GB)
Mini App (miniapp/, Cloudflare Pages + _worker.js proxy /api/bridge)
                     └─ on-phone studios; handoff tokens both ways (24h, user-bound)
Core (src/anjamino/) platform-independent registry/detection/pipeline (foundation)
```
Rules: Mini-App-first (start there, finish there; bot only on explicit
send/continue). Continue-in-Mini-App button only after tool selection,
except PDF (immediate, routes PDF Studio). Menus edit same message.
Job cards: Persian title, progress bar, small «کار N».

## 4. Code map
| Path | What |
|---|---|
| `tgcloud/schema.js` | DB schema (see §6) |
| `tgcloud/handlers/` | message, callback_query, inline_query, channel_post |
| `tgcloud/endpoints/` | worker.js (claim/chunks/complete/broadcast/maintenance photo), bridge.js (Mini App) |
| `tgcloud/lib/` | catalog, ui, tools, instant (229), membership, prefs, handoff, panel, maintenance |
| `worker/runner.py` | VM runner: claim, download (chunk/MTProto), run pack, upload, complete/fail |
| `worker/accept_pack.py` | ZIP acceptance checker for worker packs |
| `worker-pack1/` | 113 processing engines + tests (102) |
| `miniapp/` | app.js shell, studios (image/pdf/copy/textdev/datadesign/utilities/media/files/bespoke/instant), catalog build, vendor fonts/libs, `_worker.js` |
| `parked/liquid-glass/` | full Liquid Glass, parked, NOT loaded/deployed |
| `src/anjamino/`, `tests/` | core foundation + 7 tests |
| `audit/` | jsdom 552-tool render audit |
| `astra-rebuild/extracted/` | Astra modules 63–86 run-tested + builders + EXTRACTION-STATUS |
| `docs/` | this file, SESSION-HANDOFF, COVERAGE, BLUEPRINT, ROADMAP, DESIGN, BOTFATHER, audits, catalog-chunks |

## 5. Flows
- File/text in → detect → panel of relevant tools → params → job queued →
  worker claim → progress edits → output + done card + next-step suggestions.
- Bot→MiniApp: `?tool=<id>&handoff=<token>`; MiniApp downloads 768KB chunks
  (20MB cap; MTProto path for larger in bot), injects into tool, or runs in worker.
- MiniApp→Bot: `send_result` (50k chars) / chunked upload (20MB) → input row + panel.
- Deep links: `/start tool_<id>`, `?tool=<id>`, chat menu button "Open".
- Large files: Bot API 20MB in / 50MB out; MTProto extends both to 2GB
  (verified live job 35, 2026-12-19).

## 6. DB schema (tgcloud/schema.js)
users(id, telegram_id unique, username, first_name, language, created_at) ·
inputs(id, owner, chat_id, kind, text_value, file_id, file_name, file_size,
mime_type, source_message_id, created_at) · jobs(id, owner, chat_id, input_id,
input2_id, tool_id, params JSON, status, progress, status_message_id, error,
timestamps) · favorites(id, owner, tool_id) · settings(key PK, value) ·
upload_chunks(id, job_id, idx, data).

## 7. Config (names only — never values in repo/chat)
Bot token (locked `worker/.bot-token`), worker secret (settings table +
locked file), MTProto api_id/api_hash + session (locked files), tgcloud CLI
access token (secure vault), Cloudflare account. See CONFIGURATION.md.

## 8. Known bugs / limits (honest)
- Gemini side-by-side (2026-12-19): language toggle remount wipes some tool
  state; Persian tofu in some monospace; Persian search «تبدیل» weak in places;
  BiDi number/unit inversion; 544 vs 552 copy; directory filter gaps.
  Full reports: docs/GEMINI-AUDIT.html, docs/GEMINI-SIDEBYSIDE.html.
- PDF encrypt/decrypt/password/office conversion: bot worker, not on-phone.
- LaTeX no compile; YAML subset; HTTP tools CORS-limited; HEIC/AVIF varies;
  GIF banding; MediaRecorder varies by device; bridge cap 20MB.
- Client Mini App gate is not server auth until initData HMAC everywhere;
  bridge validates initData server-side.
- Bot mapped count discrepancy: catalog chunks say 530 mapped / 22 unmapped
  vs prompt 532/20 — verify before quoting.
- Astra rebuild incomplete extraction (see §9).

## 9. Astra rebuild status
Giant rebuild designed (waves 0–9, dynamic model/local engine router, dark
`MODEL_API_ENABLED`). Extracted + RUN-tested: modules **63–86**
(Wave3 parts3–4, Wave4 parts1–4) in `astra-rebuild/extracted/modules/`.
Missing in Arena chats: Wave0 parts1–5, Wave1, Wave2, Wave3 parts1–2.
Arena has no export; extraction line-wraps corrupt long lines — every
builder MUST be executed and generated modules syntax-checked.
Next: extract remaining, Wave5 media/files/security with small outputs,
integrate, detailed Gemini test, then bot rewrite. Details: EXTRACTION-STATUS.md,
docs/ASTRA-REBUILD-PROMPT.md, docs/catalog-chunks/.

## 10. Lessons / rules
- Test every button end-to-end before announcing live. Never present a slice as finished.
- Telegram Serverless: no npm/fs/setTimeout/btoa; manual base64; answer callback once;
  audit imports; new module must be in changed_sources AND runner load_sources.
- Errors to users: one plain Persian sentence + next step, never traceback.
- Secrets: secure vault / locked files only, never chat/repo/memory.
- Estimates: real probing only, never guessed numbers as facts.
- Owner: Persian in jellykit chat, casual tone, short replies, clean fa/en formatting.

## 11. Next steps (prioritized)
1. Owner decision: GitHub public/private, re-lock Mini App, restart timing.
2. Extract Astra waves 0–3p2; Wave5–9; integrate giant version.
3. Fix 6 Gemini bugs; detailed مو‌به‌مو Gemini test.
4. Bot rewrite aligned to final Mini App; dynamic API provider/key/budget.
5. Production hosting/monitoring/privacy; BotFather profile confirmation.
