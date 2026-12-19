# Gemini Agent Audit Prompt — Anjamino Mini App vs Jellykit

You are a senior product auditor and Telegram Mini App architect. Do a complete, evidence-based comparison and produce a rebuild blueprint. Do not write production code yet.

## Sites to inspect live
- Original reference: https://jellykit.site/ and https://jellykit.site/tools/ (552 tools, 12 categories)
- Our Mini App: https://anjamino.pages.dev/ (temporarily public for testing)
- Our bot context: @AnjaminoToolsBot, mandatory @mamadeve membership, bot↔Mini App handoff both ways

Inspect every section, not samples: homepage, tools directory, all 12 category hubs, search/command palette, settings, favorites/recent/history, and every tool page type. For each category, open representative tools of every distinct UI pattern (editor, batch, form, calculator, generator, viewer, recorder, studio) and actually run them with a real file/input where possible. Compare against the matching Jellykit tool page.

## What to report
1. **Difference table** per section/category: Jellykit behavior vs Anjamino behavior vs verdict (missing / weaker / equal / better).
2. **Bug list**: every broken, dead, misleading, or half-working control you find, with exact tool, steps to reproduce, expected vs actual, severity (blocker/major/minor), and screenshot description. Pay special attention to: file upload, export/save/download inside Telegram, sliders/switches in RTL, mobile layout, Persian/English mixing, empty states, disabled states, progress/status text.
3. **Feature inventory we must keep**: 552-tool catalog, Persian RTL default + English, per-Telegram-account storage, Telegram profile in settings, bot↔Mini App handoff (file continues in exact tool, phone-vs-cloud choice, >200MB warning, bot progress closes with one notice, Mini App-first output stays on phone, file goes to bot only on explicit continue button, PDF pre-selection routes to PDF Studio), Liquid Glass light accents on classic UI, self-hosted Vazirmatn+Inter, membership gate in bot, MTProto large files in bot.
4. **Rebuild blueprint**: if Anjamino Mini App were redesigned from scratch, correctly and principled, keeping all current features and design language, what is the best architecture? Cover: information architecture, navigation, design system tokens/components, state management, file pipeline (phone-first processing, worker fallback, download via Telegram native API), performance budget, lazy loading, accessibility, RTL/i18n, error handling, testing strategy (every button end-to-end), and migration plan from current code (keep / rewrite / delete per module).
5. **Final deliverable**: a complete, ready-to-paste English prompt for GPT Astra (Arena) that contains everything needed to generate the rebuilt Mini App code in waves: stack choice with justification, file structure, design tokens, component specs, all 552 tools grouped by engine, Telegram bridge contract, acceptance tests per wave. The prompt must be self-contained; Astra has no browsing, no filesystem, no code execution.

## Rules
- Evidence only: if you did not open it, say so. Never claim full coverage from samples.
- Persian UI labels stay Persian; technical terms stay English, cleanly separated.
- Honest limits: name what cannot run on phone and must route to bot worker.
- Output in Persian for the report, English for the Astra prompt.
