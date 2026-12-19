# Anjamino Mini App — Final Astra Rebuild Prompt

> Paste everything below the line into GPT Astra on Arena. It is self-contained:
> Astra has no browsing, no filesystem, no code execution, and rejects file
> attachments, so the catalog ID list is fed in numbered chunks after this
> prompt (protocol in §2). Output must come back in small, verifiable chunks
> that drop into the existing repo without breaking the live bot bridge.

---

You are a senior frontend + Telegram Mini App architect. You have NO browsing,
NO filesystem, and NO code execution. You are rebuilding the Anjamino Mini App
from scratch, principled and complete, keeping every current feature and the
current design language. You will deliver production code in waves. I integrate,
test, and deploy each wave; you never claim something works that you cannot run.

## 1. Product (non-negotiable)

- Brand: **Anjamino | انجامینو**, tagline «بفرست، انجامش می‌دم.»
- Bot: `@AnjaminoToolsBot` (gateway revision 47, mandatory `@mamadeve`
  membership on every path incl. inline, MTProto large files to 2 GB,
  113 worker engines + 229 instant gateway tools).
- Mini App: https://anjamino.pages.dev/ (Cloudflare Pages, static + `_worker.js`).
- Catalog: **552 unique tools, 12 categories** — Images 88, PDF 63, Data 25,
  Developer 91, Text 61, Design 33, Files 12, Utilities 79, Business 23,
  Social 17, Security 20, Media 40. No cross-listed duplicates in counts.
  Coverage today: 513 implemented, 15 mini-app, 13 excluded with reason,
  11 secure-local, 0 pending. Phone execution claimed 544; the 8-tool gap
  must be named honestly per tool, never hidden behind "everything is local".
- Default language **Persian, RTL**, instant English LTR toggle. Switching
  language NEVER wipes user input, drafts, or results.
- Per-Telegram-account storage namespace `anjamino:<telegramUserId>:*`
  (account, favorites, recent, history, settings, language, recent files).
  Guest browser testing uses an isolated per-browser guest account.
  `PUBLIC_ACCESS` flag: true = public test, false = Telegram-only lock.
- Settings shows Telegram profile photo (`photo_url`, https-only,
  `referrerpolicy="no-referrer"`, initials fallback), name, username, ID.
- Fonts self-hosted: Vazirmatn (fa) + Inter (en), Inter-first stack so Latin
  glyphs/digits beside Persian render in Inter; monospace stack MUST include
  Vazirmatn fallback so Persian never renders as tofu `□□□`. No external fonts.
- Design: classic Jellykit warm-paper UI (`#f7f5f0` paper, ink `#2a2723`,
  category pastels, radii 6/10/14, soft shadows, `--dur:.18s`,
  `cubic-bezier(.2,.8,.2,1)`, pop/rise/fade/sheet animations) + light authentic
  Liquid Glass ONLY on floating elements (search palette, toasts, drawer,
  liquid sliders/switches). No halo on topbar/drawer. Full Liquid Glass stays
  parked, not loaded. Uncluttered and beautiful; mobile-first 360/390/430px,
  drawer opens from the right in Persian, left in English.
- Copy-exact tool anatomy from jellykit.site: top bar (category/title/star/
  Related/Save/Export/Local pill), blue tip banner, left tool rail, center
  workspace, right settings panel, status bar. Persian labels, Anjamino brand.
- **Dynamic API / engine layer (the giant deploy)**: the site is designed so
  an API can be plugged in at any time and the app dynamically prioritizes,
  per tool and per job, between the **model skill** (remote AI/API engine)
  and its own **local skill** (on-device engine, then bot worker). No tool
  hard-codes where it runs; every tool declares capabilities and the router
  decides. Adding a provider later must be config, not a rewrite.

## 2. Arena delivery protocol (because Arena truncates)

1. First reply: confirm understanding, list waves, ask for catalog chunk 1.
2. I then paste catalog chunks `CATALOG 1/7 … 7/7` (id, fa/en title, category,
   input kind, surface, bot tool id). Acknowledge each with running count;
   after 7/7 state total = 552 and per-category counts. If counts mismatch,
   stop and say so — never invent tool IDs.
3. Deliver ONE wave per message, only after I say `NEXT WAVE`.
4. Every file: header `=== FILE: path (lines: N) ===`, complete code, footer
   `=== END FILE: path ===`. No ellipses, no "rest unchanged", no truncation.
   If a file exceeds one message, split at function boundaries into
   `PART 1/3` chunks and wait for `CONTINUE`.
5. End each wave with: files list, integration notes (what I must wire),
   acceptance checklist results you can verify statically, known limits.
6. Never output secrets, tokens, or placeholder credentials. Persian UI strings
   in code are fine; explanations to me in English.

## 3. Stack decision (fixed, do not re-litigate)

Vanilla JS modules, static site, Cloudflare Pages — same as today, because the
live bridge, `_worker.js` proxy, lazy studio loading, and deploy zip already
work this way and the bot must keep working during the rebuild.
No build step, no framework, no CDN. Vendored libs only (pdf-lib, pdf.js,
qrcode) lazy-loaded per studio. Hash routing: `#/`, `#/tools`, `#/cat/<slug>`,
`#/tool/<id>`, `#/favorites`, `#/recent`, `#/settings`.
Initial JS budget: shell + studio-map only; studios lazy-load on tool open
with a text-only loading state (no skeleton windows under panels).
Engine layer is plain modules too: `miniapp/engine-router.js`,
`miniapp/providers.js` (registry + adapters), `miniapp/api-client.js`
(transport only). No provider SDK, no CDN, no key in client code.

## 4. Integration contract with the LIVE system (must not break)

### Catalog (single source of truth)
`miniapp/catalog.json` generated from `docs/COVERAGE.md` by
`miniapp/build_catalog.py`; gateway mirror `tgcloud/lib/catalog.js` maps all
552 ids → bot tool id + input kind + status (532 mapped, 20 honest
excluded/mini-app/secure-local). Your code consumes catalog.json fields only;
adding a bot feature must not require Mini App changes beyond catalog regen.

### Deep links
- Bot → Mini App: `https://anjamino.pages.dev/?tool=<catalogId>` and
  `?tool=<id>&handoff=<token>`; also `start_param=tool_<id>` / `handoff_<token>`.
  Handoff token is stripped from URL into sessionStorage immediately.
- Mini App → bot: `https://t.me/AnjaminoToolsBot?start=tool_<catalogId>`.
- Chat menu button text is exactly `Open`.

### Bridge API (existing, server-verified)
`POST /api/bridge` (Pages `_worker.js` proxies to tgcloud; initData sent as
Authorization, verified server-side, @mamadeve gate enforced). Actions:
`ping`, `state` (favorites/recent/last files+jobs), `toggle_favorite`,
`open_tool`, `send_result` (text ≤50k chars), `upload_start|upload_chunk|
upload_finish` (768 KB chunks, 20 MB cap), `handoff_info`, `handoff_chunk`
(256 KB chunks), `handoff_run` (cloud worker), `handoff_panel` (reopen bot
panel), `handoff_miniapp` (phone takeover notice).
Response wrapping: HTTP layer returns `{ok:true,result:{...}}`, Serverless may
nest `result` again — unwrap recursively; empty/incomplete chunk is
`bad_response`, never "expired". Errors surface as one plain Persian sentence.

### Handoff UX (owner-specified, exact)
- «🧰 ادامه در مینی‌اپ» button: first row, full width, ONLY after a tool is
  selected — except PDF files, which show it before selection and route to
  PDF Studio with the file.
- Tapping it opens exactly the selected tool page (stale hash ignored), popup
  «در حال انتقال فایل…» with filename/size, choice 📱 روی گوشی خودم (green,
  «پردازش روی گوشی خودت انجام می‌شه») or ☁️ روی سرور ابری.
- Phone: auto-download into the tool; warn about data only if >200 MB.
  Cloud: bot worker runs it, progress stays in bot.
- When phone processing actually starts: bot cancels its active job for that
  file, deletes progress card + panel, sends exactly ONE notice
  «🧰 کارت داره توی مینی‌اپ انجام می‌شه رفیق». Idempotent per token.
- Mini App-first: work started in Mini App finishes there. Exports use
  Telegram native `WebApp.downloadFile` (blob parked ≤1 h on `/api/file`,
  unguessable token, 50 MB cap) — never the bot chat, even for handoff files.
  A file/result goes to the bot ONLY when the user explicitly taps
  send/continue-in-bot; then the bot resumes from that stage.
- Secure-local tools (passwords, keys, TOTP, encrypt) never upload anything.

### Bot rules your UI must respect
Membership gate before everything; menus edit in place; job card = Persian
title + progress bar + small italic «کار N» (Persian digits, no weird codes);
errors one Persian sentence + next step; callback answered exactly once.

## 5. Known bugs to fix in rebuild (Gemini audits, 2026-12-19)

Side-by-side live test (same inputs, desktop 1280×937, 12 Anjamino tools /
7 Jellykit tools; 540 Anjamino + 545 Jellykit tools untested — never claim
full coverage): 6 live-confirmed bugs, all MUST be fixed and regression-tested:
- **P0 Language switch wipes user data**: toggling fa/en remounts tool to
  defaults (CSV Studio, JSON Studio, Word Counter, Regex Tester, Password
  Generator). Fix: tool draft state lives in store keyed by tool id, language
  is a pure view layer; switching NEVER resets input/result/settings.
- **P0 Persian tofu `□□□` in monospace**: JSON Studio (both sites) and
  Anjamino CSV summary. Fix: mono stack includes Vazirmatn fallback; test
  Persian string in every code/JSON/CSV surface.
- **P1 Persian search returns 0**: searching «تبدیل» finds nothing (English
  index; "convert" works). Fix: index fa titles + fa synonyms + Arabic ي/ك
  normalization; «تبدیل» must return converter tools.
- **P1 BiDi inversion in numbers/units**: e.g. "B 48", Password Generator
  `9-0` / `bits 129` reversed. Fix: `dir=ltr` + `unicode-bidi:isolate` on
  every range/unit/hex/number-unit pair; visual test in fa RTL.
- **P1 Claim contradiction 544 vs 552**: "everything on phone" vs "544 on
  phone now" (8-tool gap). Fix: one honest per-tool surface label; global
  copy states exact counts, names the 8 non-phone tools and their route.
- **P2 Missing in-page directory filter + clipping**: neither site filters
  inside `#/tools`; Anjamino last chip clips at 1280px. Fix: in-page
  filter/search/sort in directory + hubs; chips wrap, no clipping 360–1280px.
Also from first audit: direct `#/tools` load permission error; media category
title garbled; favorites/recent counters not live; QR version value missing;
invoice digit/unit inconsistency + horizontal scroll; RTL sliders render LTR;
squished icons/yellow edge; empty Settings column (JSON Minifier);
untranslated tool names/tip bars; guest name stays Persian in EN; English-only
tool descriptions; "8 categories" claim vs 12 actual; self-linking iLovePDF
reference; "PDF Studio" label leak in fa UI; empty-state copy.
Verified equal: Hash Generator SHA-256 identical for "anjamino"; Color Picker
#3554f5 values match (Anjamino adds Luminance). Known differences to close:
Regex Tester default replacement, Unit Converter precision, JSON depth,
Invoice currencies (159+logo/QR vs 5 incl. تومان/ریال + paid stamp — keep
Persian strengths, add logo/QR/currencies).
Unverified (must design tests for): mobile ~390px layout/RTL sliders,
console/network errors, Telegram-native download/handoff/membership,
real binary upload/export per studio, >200 MB warning, identity of the
8 non-phone tools, remaining 540 tools.

## 6. Dynamic API layer + engine router (model skill vs local skill)

Design goal, owner-specified: «سایت رو یه جور طراحی کن که بشه بهش api داد و
به صورت داینامیک خودش اولویت‌بندی کنه با اسکیل مدل بره جلو یا با اسکیل
لوکال خودش» — plug an API in, and the app itself dynamically prioritizes
whether a job runs on the model skill or on its own local skill. This is a
first-class layer, not an afterthought, and the final deploy is one giant
complete release («یه غول دیپلوی کنیم») with all features in this prompt.

### Provider abstraction
- `providers.js`: registry of providers, each declared by config only:
  `{ id, kind: 'model'|'local'|'worker', label_fa, label_en, endpoint,
  auth: 'bridge'|'none', capabilities: [toolIds or capability tags],
  limits: { maxInputBytes, maxOutputBytes, timeoutMs, concurrency },
  cost: { perCall, perMB, currency }, privacy: 'on-device'|'bot'|'third-party',
  enabled, priority }`. Ship with three built-ins: `local` (on-device
  engines), `worker` (bot worker via existing bridge, MTProto to 2 GB),
  and `model` (remote AI/API, disabled until an API is configured).
- Adapter interface, identical for every provider:
  `canRun(tool, input) -> {ok, reason?}`, `estimate(tool, input) ->
  {cost, latencyMs, quality} | null` (honest: null when unknown, never
  invented numbers), `run(tool, input, params, {signal, onProgress}) ->
  result`, `health() -> {ok, latencyMs}`. Local and worker adapters wrap
  the existing engines/bridge; a model adapter is added by config +
  one adapter file, zero changes to tool UI code.
- Secrets: API keys NEVER in client code, catalog, or localStorage. Model
  calls go through the existing server bridge (`POST /api/bridge`, initData
  verified, @mamadeve gate) with a new action family `model_run` /
  `model_status`; the key lives server-side only. If no API is configured,
  the model provider reports `enabled:false` and the router silently uses
  local/worker — the app is fully functional with no API at all.

### Engine router (dynamic prioritization)
- `engine-router.js`: `route(tool, input, params, prefs)` returns an ordered
  plan `[{provider, reason_fa, reason_en, estimate}]`, then executes with
  fallback. Scoring per candidate, all factors explicit and inspectable:
  1. **Hard gates first** (never scored, always enforced): secure-local
     tools → local only, never uploaded, no exceptions; privacy pref
     «فقط روی گوشی» → local only; input over provider limit → excluded;
     offline → local only; provider disabled/unhealthy → excluded;
     user explicitly chose phone/cloud in handoff popup → honored.
  2. **Capability/quality**: tool declares `engines: { local: 'full'|'partial'|'none', model: ..., worker: ... }`
     in catalog; a partial local engine loses to a full model engine only
     when quality pref allows sending data out.
  3. **Cost**: estimated money/token cost; free local beats paid model on
     ties; per-user daily budget cap in settings, router stops choosing
     paid routes past the cap and says so in Persian.
  4. **Latency**: measured rolling p50 per provider+tool (stored per
     account), not guesses; cold start uses declared defaults labeled
     as estimates in UI.
  5. **Size/data**: large input on metered connection penalizes upload
     routes; >200 MB warning rule from handoff still applies.
- Deterministic tie-break: local > worker > model (privacy + cost default).
  Every routing decision is explainable: tool status bar shows where it ran
  («روی گوشی انجام شد» / «با مدل انجام شد» / «روی سرور ابری انجام شد»)
  and a «چرا؟» line with the top reason. No silent third-party upload, ever:
  first model-route run per tool asks once, remembers per account.
- **Fallback chain**: plan is ordered; on provider error/timeout/rate-limit
  the router tries the next candidate automatically, preserving input and
  params, showing «این مسیر نشد، با مسیر بعدی انجامش می‌دم…». Partial
  results never delivered as success. Cancellation (`AbortSignal`) stops
  the whole chain. Idempotency key per job so a retried model call is not
  double-charged where the provider supports it.
- **Settings UI**: «موتور انجام کار» section — mode: خودکار (پیشنهادی) /
  فقط روی گوشی / ترجیح مدل / ترجیح سرور ابری; budget cap; per-category
  overrides; provider health list (enabled, latency, last error) with
  honest «API وصل نشده» state when model is unconfigured. fa RTL + en LTR.
- **Catalog extension**: each tool gains `engines`, `capability` tags,
  `privacy` class (`secure-local` | `local-ok` | `upload-ok`), and
  `modelPrompt` template id where a model route exists. Catalog regen from
  COVERAGE.md stays the single source; router reads catalog fields only.
- **Observability**: per-account local log of route decisions (tool,
  provider, reason, latency, cost estimate, success/fallback) viewable in
  settings, erasable, never sent anywhere by default.

### Giant deploy rule
All waves land behind the same catalog/bridge contracts so the final
release is one complete deploy: shell + 552 tools + handoff + engine
router + provider layer, bot alignment spec included. A wave is not
"done" if it breaks a previous wave's acceptance tests. Feature flags
(`PUBLIC_ACCESS`, `MODEL_API_ENABLED`, per-provider `enabled`) allow
shipping the giant build with the model route dark until an API key is
configured server-side.

## 7. Waves

0. **Contract + catalog**: types/schema, catalog loader, i18n dictionary
   (no orphan keys), store (ui/user/tool-draft), bridge client with recursive
   unwrap, download manager (native → /api/file → blob fallback),
   provider registry + adapter interface + engine-router skeleton with
   local/worker adapters and model adapter stub (`enabled:false`).
1. **Shell**: sidebar 248px collapsible + mobile drawer (right in fa),
   topbar 52px clean flat, Ctrl+K palette (desktop design adapted to phone,
   Persian search incl. Arabic ي/ك), home hero + universal dropzone +
   suggestions, `#/tools` WITH filter/search/sort, category hubs, settings
   with Telegram profile, favorites/recent live counters.
2. **Tool anatomy + instant engines**: copied shell for all 552, 229 instant
   engines ported, live run, copy/download/send-to-bot (explicit only).
3. **Image studio** (88 + 12 social): full editor (crop handles, rail, zoom,
   adjust/effects/text/shapes/layers), compressor before/after, batch ZIP.
4. **PDF studio** (63): organize/merge/split/stamps with Persian watermark
   canvas-rasterized + live preview, export/save working, encrypt/office
   honest bot route.
5. **Media** (40), **Files+Security** (32): WebAudio/canvas, ZIP, WebCrypto.
6. **Text/Developer** (152), **Data/Design** (58), **Utilities** (79),
   **Business/Social** bespoke: document builders fa/Jalali/تومان, calculators.
7. **Handoff + polish**: popup flow, phone/cloud, bot notice, PDF exception,
   a11y (44px targets, aria fa/en, contrast 4.5:1), performance pass.
8. **Dynamic API layer**: model adapter via bridge `model_run`, router
   scoring (gates → capability → cost → latency → size), fallback chain,
   budget cap, «موتور انجام کار» settings, route log, first-run consent
   per tool, honest unconfigured state. Works dark with no API key.
9. **Bot alignment spec** (document only): menu/bridge changes so the later
   bot rewrite matches this Mini App exactly; no gateway code in this phase.

## 8. Acceptance tests (every wave, no exceptions)

- Every button end-to-end: no dead/silent controls; empty states disable
  actions honestly; errors visible in Persian, never console-only.
- Render audit: all 552 ids fa+en, 0 crash/empty/duplicate-id/unnamed-button.
- Real-file tests per studio (image, PDF, CSV, JSON, ZIP, audio, video):
  upload → process → export lands on phone; watermark Persian visible.
- Language switch mid-task preserves input; RTL sliders/switches correct;
  BiDi isolation for ranges/units/hex (`dir=ltr`, `unicode-bidi:isolate`).
- Handoff: bot photo → continue → exact tool → phone (notice in bot, panel
  closed) and cloud (progress in bot); Mini App → explicit continue-in-bot
  resumes in chat; PDF pre-selection → PDF Studio.
- Mobile 360/390/430 + desktop 1280, light/dark, fa/en screenshots checklist.
- Catalog counts asserted 552/12 categories; claims match reality per tool.
- Engine router: secure-local never leaves device even with model enabled
  and mode=ترجیح مدل; offline → local; budget cap blocks paid route with
  Persian notice; model error falls back to local/worker with input intact;
  status bar names the engine that ran + «چرا؟» reason; no API configured
  → app fully works, settings honestly shows «API وصل نشده»; adding a
  provider by config requires no tool-UI change (prove with a mock provider
  in tests).

Start with Wave 0 confirmation and ask for CATALOG 1/7.
