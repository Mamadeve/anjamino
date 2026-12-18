# Blueprint

## Product definition

A smart toolbox bot, not a Telegram copy of a 552-page tools website.

The user sends a file, text, or link. The bot identifies it, offers only relevant
actions, accepts natural-language instructions, and can chain several operations
into one job.

## Source catalog

Checked on 2026-12-18: Jellykit lists 552 tools in 12 categories:

| Category | Tools |
| --- | ---: |
| Image | 88 |
| PDF | 63 |
| Data | 25 |
| Developer | 91 |
| Text | 61 |
| Design | 33 |
| Files | 12 |
| Utilities | 79 |
| Business | 23 |
| Social | 17 |
| Privacy & security | 20 |
| Media | 40 |

Many entries are variants of one engine. JPG→PNG, PNG→WebP, and WebP→JPG are one
image-conversion engine with different parameters. The same applies to case
converters, unit converters, social image sizes, PDF page operations, and most
calculators.

Target shape: roughly 100–150 real capabilities covering the useful catalog,
exposed through search, smart suggestions, natural language, and a Mini App.

## Experience layers

1. **Smart inbox** — send anything; get detected type, metadata, and best actions.
2. **Natural language** — Persian/English instructions mapped to validated tool
   calls. The model never executes arbitrary code; it only selects registered
   tools and parameters.
3. **Buttons** — short, contextual actions for the current file.
4. **Mini App** — visual editors: photo, PDF pages, screenshot framing, color,
   gradients, invoice builder, CSV studio.
5. **Inline mode** — quick text/developer/calculator/QR tools in any chat.
6. **Presets and pipelines** — saved chains such as “Instagram post”,
   “compress + strip metadata + rename”, or “invoice PDF”.
7. **History and favorites** — recent tools, saved presets, job status.

## System architecture

```text
Telegram chat / Mini App / Inline
              |
        Bot gateway
   auth, routing, menus,
   natural-language mapping
              |
        Job service
   validation, queue, state,
   progress, cancellation
        /            \
 Light tools       Heavy workers
 text/dev/data     image/PDF/media
 instant           ffmpeg, Pillow,
                   PDF engine, LibreOffice
        \            /
      Temporary object storage
              |
      Result delivery + cleanup
```

### Components

- **Tool registry:** every capability declares id, category, input kinds,
  surfaces (chat/mini-app/inline/worker), aliases, parameter schema, and handler.
- **Detector:** extension + magic bytes + content sniffing. Never trust the file
  name alone.
- **Router:** ranks tools for the detected input and user intent.
- **Pipeline runner:** output of one step becomes input of the next, with type
  checks between steps.
- **Job service:** queued/running/done/failed/cancelled states, progress,
  idempotency, retry only for safe steps, restart recovery.
- **Storage:** temporary per-job objects with expiry and deletion after delivery.
- **Large files:** Bot API for normal files; MTProto path for large download and
  upload, reusing lessons from the compression bot.
- **Admin:** usage by tool, failure reasons, queue health, worker health, limits,
  broadcast, feature flags.

## Safety and quality rules

- Validate type, size, dimensions, page count, duration, and archive contents
  before processing.
- Protect ZIP extraction against path traversal and zip bombs.
- Never execute uploaded code, macros, or HTML.
- Strip metadata only when the user chooses it or the preset says so.
- Show honest estimates only from real probing/sample work, never fixed ratios.
- If processing cannot improve a file, say so plainly and do not deliver a worse
  result silently.
- Delete temporary files on completion, cancellation, failure, and expiry.
- Keep secrets in locked configuration; never in code, logs, or memory files.
- Every engine ships with tests and one real end-to-end sample before release.

## What not to bring into chat

Screen/webcam recording, keyboard/browser inspectors, stopwatch/timers, and heavy
code playgrounds belong in the Mini App or nowhere. Duplicate landing-page tools
become parameters of one engine, not separate menu items.

## Monetization-ready, not monetization-first

Free core tools; later limits can apply to batch size, large files, priority
queue, saved presets, and business document templates. Architecture records
usage from day one so limits do not require a rewrite.
