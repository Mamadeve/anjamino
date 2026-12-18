# Anjamino design language

Calm, minimal, beautiful. Never cluttered.

## Palette (profile / Mini App)
- Deep teal `#0B4F5C` — primary
- Warm amber `#E39A2D` — accent, used sparingly
- Soft cream `#F7F0DF` — background
- Ink `#17323A` — text

Profile mark: teal toolbox, amber checkmark handle, cream ground.
`assets/anjamino-profile.png`

## Chat rules
- One idea per message. Short lines, generous blank lines.
- At most one emoji per line; emoji is a signpost, not decoration.
- Titles bold (HTML), details plain, filenames in code style.
- Buttons: two per row, short Persian labels, one clear next action.
- Status flow uses the same three beats everywhere:
  `⏳ در صف` → `⚙️ در حال انجام` → `✅ انجام شد` / `❌ نشد`
- Numbers and sizes in Persian digits with real measured values.
- Errors: one plain Persian sentence + what to do next. No tracebacks.
- User content is always escaped; tool results are sent as plain text.
