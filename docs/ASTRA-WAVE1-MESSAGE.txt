# Astra Wave 1 — ready-to-send message (Arena account 2, existing thread)

> Send order: (1) paste `ASTRA-REBUILD-PROMPT.md` below its line, (2) catalog
> chunks CATALOG 1/7…7/7 when Astra asks, (3) paste the message below.
> Account: limoolife@gmail.com thread (Phase 2 blueprint already there).
> Model: gpt-6.3-astra-medium. Attachments are rejected — text only.

---

NEXT WAVE — Wave 1 (Shell), after Wave 0 contract confirmation.

Context you already have from this thread: Anjamino Phase 2 blueprint, Wave A
spec, 552-tool catalog in 7 chunks. The full rebuild prompt I just pasted is
now the single source of truth; where it conflicts with earlier messages, it wins.

Deliver Wave 1 ONLY: the complete Mini App shell.
- `miniapp/index.html`, `miniapp/styles.css`, `miniapp/app.js`,
  `miniapp/studio-map.js` (552 ids → studio, lazy-load stubs with honest
  text-only loading state, no skeleton windows).
- Sidebar 248px collapsible; mobile drawer opens from RIGHT in Persian,
  left in English; topbar 52px clean flat, no halo, SVG line icons.
- Ctrl+K command palette: desktop design adapted to phone width, Persian
  search incl. Arabic ي/ك normalization and fa synonyms — searching «تبدیل»
  MUST return converter tools (live bug P1).
- Home: hero + universal dropzone + suggestions + recent/favorites with
  LIVE counters; `#/tools` directory WITH in-page filter/search/sort
  (live bug P2), chips wrap with no clipping at 360/390/430/1280px;
  12 category hubs with exact counts (88/63/25/91/61/33/12/79/23/17/20/40).
- Settings: theme light/dark/system, language fa/en, Telegram profile
  (photo_url https-only + initials fallback), per-account storage namespace
  `anjamino:<telegramUserId>:*`, PUBLIC_ACCESS flag, erase-current-account.
- Language switch is a pure view layer: it NEVER wipes tool input/drafts
  (live bug P0 — draft store keyed by tool id, designed in Wave 0, honored here).
- Fonts: self-hosted Vazirmatn + Inter, Inter-first stack; monospace stack
  includes Vazirmatn fallback — Persian must never render `□□□` (live bug P0).
- BiDi: every number/unit/range/hex isolated `dir=ltr` +
  `unicode-bidi:isolate` (live bug P1, e.g. "B 48" must read "48 B").
- Honest copy: exact counts only; never "everything on phone" while 8 tools
  are non-phone — name surface per tool (live bug P1, 544 vs 552).
- Design: classic Jellykit warm paper `#f7f5f0`, ink `#2a2723`, category
  pastels, radii 6/10/14, `--dur:.18s`, `cubic-bezier(.2,.8,.2,1)`;
  light Liquid Glass ONLY on palette/toasts/drawer/sliders/switches.
- Bridge client stub wired to existing `POST /api/bridge` contract
  (recursive unwrap of `{ok,result}`; empty chunk = `bad_response`).
  Deep links `?tool=<id>`, `?handoff=<token>` (strip token to sessionStorage),
  `start_param` — routing only this wave, handoff UX is Wave 7.

Delivery protocol (Arena truncates): ONE file per message unless small;
header `=== FILE: path (lines: N) ===`, complete code, footer
`=== END FILE: path ===`; no ellipses, no "rest unchanged"; split at
function boundaries into PART 1/3 and wait for CONTINUE.
End with: files list, integration notes, static acceptance checklist,
known limits. Never claim runtime behavior you cannot execute.

Acceptance for this wave: shell renders fa RTL + en LTR; drawer side correct
per language; «تبدیل» search returns converters; directory filter/sort works;
no chip clipping 360–1280px; counters update live; settings profile +
storage namespace correct; catalog counts asserted 552/12.
