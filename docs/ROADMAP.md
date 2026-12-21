# Roadmap

## Phase 0 — Foundation ✅ done

- [x] Product shape and architecture decided
- [x] Plugin tool registry
- [x] Input detection and tool suggestions
- [x] Pipeline runner
- [x] First text, developer, file, and image engines
- [x] Automated tests for the core

## Phase 1 — Telegram MVP ✅ done in v1

- [x] Create the Telegram bot and secure token storage
- [x] `/start`, smart inbox, contextual buttons, tool search
- [x] Job states, progress, cancel, result delivery, cleanup
- [x] Image pack: compress, convert, resize, crop, rotate, watermark, metadata
- [x] PDF pack: merge, split, extract, rotate, compress, images↔PDF, text extract
- [x] File pack: inspect, hash, ZIP create/extract, rename, compare
- [x] Text/developer pack from the foundation engines
- [x] QR/barcode generate and scan
- [x] Persian + English interface

Exit test: a new user sends a photo, a PDF, and a JSON text and completes a real
task with each, without instructions from us.

## Phase 2 — Media and large files ✅ done in v1

- [x] Video compress/convert/trim/crop/resize/speed/GIF/frames/extract audio
- [x] Audio trim/convert/normalize/silence removal/join/speed/pitch
- [ ] Honest pre-analysis and estimates for media
- [ ] MTProto large-file download/upload
- [ ] Restart-safe checkpoints for long jobs
- [ ] Batch processing with ZIP results

## Phase 3 — Mini App studios (Phase 2 of the Astra plan; after v1 live test)

- [ ] Photo editor and screenshot studio
- [ ] PDF page organizer, signer, annotator, redactor
- [ ] CSV/JSON studio with charts
- [ ] Color, gradient, CSS, and SVG studio
- [ ] Invoice/receipt/quote builder
- [ ] Social image maker with platform presets

## Phase 4 — Intelligence and automation

- [ ] Natural-language tool selection with parameter confirmation
- [ ] Saved pipelines and personal presets
- [ ] Favorites, history, recent files, smart defaults
- [ ] Inline mode for quick tools
- [ ] Admin analytics, feature flags, abuse limits

## Phase 5 — Full catalog coverage (422/552 implemented in v1; 93 pending)

- [ ] Data tools: clean, dedupe, sort/filter, convert, chart, statistics
- [ ] Business calculators and document generators
- [ ] Design/CSS/SVG generators
- [ ] Security tools: password/key generation, encrypt/decrypt, redaction
- [ ] Utilities: units, dates, finance, random, QR/barcode variants
- [x] Coverage matrix mapping every Jellykit entry to an engine, a Mini App
      surface, or an explicit exclusion with a reason

## Phase 6 — Production (v1.0.0 tagged locally; GitHub push pending repo confirmation)

- [ ] Always-on hosting decision and deployment
- [ ] Monitoring, backups, error alerts, worker autoscaling rules
- [ ] Privacy policy, terms, support flow
- [ ] Optional premium limits and payments

## v1 status (2026-12-19)

Gateway revision 20 live, 146 instant tools, 103 worker engines,
422/552 catalog tools implemented (see COVERAGE.md). Remaining: 93 pending
tools, MTProto large files, Mini App site rebuild, GitHub v1 push.

## v1.0.0-beta.1 (2026-12-21)
GitHub-transfer ready. Maintenance ON (rev48). Next: owner chooses
public/private + push; Astra extraction completion; Gemini detailed test;
bot rewrite; dynamic API. See HANDOFF-AGENT.md §11.
