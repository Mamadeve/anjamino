# Jellykit (`jellykit.site`) Reverse-Engineering Report & Telegram Mini App Rebuild Blueprint

**Target audited:** `https://jellykit.site/` and `https://jellykit.site/tools/` (official site by Abhinav Jha, `@AbhinavXJ`, launched Oct 31, 2026)  
**Audit date:** 2026-12-18 (read-only live DOM/CSS inspection)  
**Rebuild target:** Bilingual Persian (`fa`, RTL) / English (`en`, LTR) Telegram Mini App — vanilla JS (no build step), 100% client-side execution.

> **Source verification note:** Third-party clones (`jellykit.dev`, `jellykit.net`, `jellykit.org`, `jellykit.space`, `jellykitsite.github.io`) exist online and are explicitly disclaimed on `jellykit.site` as unaffiliated. Every fact below is drawn strictly from `jellykit.site`. Uninspected loaded-workspace states and unexposed `@media` rules are explicitly marked **`UNVERIFIED`**.

---

## 1. TRUNK (تنه)

### 1.1 Information Architecture & Page Types

Jellykit uses a static-first multi-page Next.js App Router layout (`/_next/static/chunks/3z5o_js1jqum6.css`) with zero login, zero backend file upload, and browser-local persistence (`localStorage` / IndexedDB).

| Page Type | URL Pattern | Role & Key Blocks |
| :--- | :--- | :--- |
| **Homepage / Dashboard** | `https://jellykit.site/` | Hero (`552 free tools`), **Universal Drop Zone**, Sponsors strip, Quick-link category pills, Quick actions (12 tools), Recent files, Favorites, Top 20 most used, Common tasks (11), 12 numbered category preview cards, Footer. |
| **Full Directory** | `https://jellykit.site/tools/` | H1 `All 552 tools`, 12 anchor jump chips (no inline filter bar), `Categories at a glance` table, `Jellykit vs upload-based tool sites` table, 12 category sections with **552 expandable `<details>` entries**, FAQ. |
| **Category Hub (×12)** | `https://jellykit.site/<slug>/` (`/images/`, `/pdf/`, `/data/`, `/developer/`, `/text/`, `/design/`, `/files/`, `/utilities/`, `/business/`, `/social/`, `/security/`, `/media/`) | Color-coded hero banner (`01 / 12 · Images`, etc.), **Featured** cards (2–3 illustrated), **Popular** row (omitted on small categories like Files), **All `<Category>` tools** flat grid with inline filter, sort (`Recommended`, `Popular`, `Recently used`, `A–Z`), and `"Works with"` type chips. |
| **Career (Sponsored)** | `https://jellykit.site/career/` | Listed in sidebar (`Career 1`) and homepage pills, **omitted** from `/tools/` and footer. Contains 1 sponsored external card (`Clave`, not a local tool). |
| **Individual Tool (×552)** | `https://jellykit.site/tools/<slug>/` | Top tool bar (breadcrumb, Star favorite, Related, contextual export/copy actions, `Local` pill), workspace / drop zone, bottom status bar, below-the-fold guide/comparison/FAQ, `Related tools` grid, `Popular tools` grid. |
| **Utility / Meta Pages** | `/about/`, `/recent/`, `/favorites/`, `/settings/`, `/blog/`, `/contact/`, `/privacy/`, `/terms/` | Local history/favorites management, theme/storage controls, documentation, and legal pages. |

### 1.2 Global Layout Shell

| Shell Zone | Dimensions & Structure | Observed Controls / Content |
| :--- | :--- | :--- |
| **Left Sidebar** | `248px` (`--sidebar-width`), bg `--paper-2` (`#f2efe8` light / `#121110` dark), collapsible to icons | Brand logo + collapse toggle; `Search everything (Ctrl K)` trigger; primary links (`Home`, `All tools`, `About`, `Recent`, `Favorites`); collapsible `Tools` list with **13 entries** (12 categories + `Career 1`), colored rounded icon badges, right-aligned counts, chevron; pinned bottom yellow `Buy me a coffee` CTA + compact links (`Blog`, `Contact`, `Privacy`, `Settings`). |
| **Topbar (Header)** | `56px` (`--header-height`), bg `--surface` (`#fdfcf9` light / `#1e1d1b` dark) | Left: page breadcrumb (`Dashboard`, `All tools`, or `<Category icon> <Category> / <Tool Title>`) + `Ctrl K` search hint. Right: `Language` dropdown (`EN`, 22+ languages listed — see note below), mint **`Local`** status pill, theme toggle (moon icon), Settings gear link. On tool pages, adds tool-specific actions (`Add to favorites`, `Related`, `Copy`, `Export`, `PDF`, `SVG`, `PNG`, `Print`, `Save`, `New`). |
| **Main Content** | Centered column; desktop viewport `1280px` flanked by right sponsor panel on homepage | Hero / workspace / drop zone / SEO documentation blocks. |
| **Tool Status Bar** | Pinned below workspace on tool pages | Left: live state summary (e.g., `2 matches · 0.1 ms`, `Version 2 · 25×25 modules · 19 bytes`, `3 items · total $3,775.80 · saved in this browser`, `Open an image to start editing`). Right: `Runs in this browser · nothing uploaded`. |
| **Global Search (`Ctrl+K`)** | Command palette modal, input width `~605px` | `role="combobox"` (`18px` font-semibold, `tracking-[-0.01em]`), placeholder `"Search tools, categories, recent files…"`, `Esc` keycap badge, active row highlighted in `--yellow`, footer hint (`↑ ↓ navigate`, `Enter open`, green dot `552 tools · runs locally`). |
| **Footer** | Bottom of main column | `Buy me a coffee`, `X @AbhinavXJ`, email (`mailto:`), `Contact`, `About`, `All 552 tools`, `Blog`, `Terms`, plus 12 category links (**Career** omitted). |

> **Language selector note:** The live `EN` dropdown lists 22 languages: `EN`, `ZH`, `JA`, `ES`, `FR`, `DE`, `HI`, `PT`, `RU`, `TE`, `TA`, `PL`, `NL`, `KN`, `VI`, `ID`, `UR`, `BHO`, `MAI`, `KO`, `BN`, `TR`. **Persian (`FA`) is not currently in Jellykit's language list** — our Telegram Mini App must add `fa` (`dir="rtl"`) natively from day one.

### 1.3 Design System Tokens (Extracted from Live Stylesheet)

Stylesheet observed: `https://jellykit.site/_next/static/chunks/3z5o_js1jqum6.css`  
Theme switching: `html[data-theme="light"]` / `html[data-theme="dark"]` (also supports `SYSTEM` in `/settings/`).

#### Surface, Ink, Border & Semantic Tokens

| Token | Role | Light Mode (`:root`) | Dark Mode (`data-theme="dark"`) |
| :--- | :--- | :--- | :--- |
| `--paper` | Page background | `#f7f5f0` (`rgb(247,245,240)`) | `#161513` |
| `--paper-2` | Sidebar / secondary bg | `#f2efe8` (`rgb(242,239,232)`) | `#121110` |
| `--surface` | Card / topbar surface | `#fdfcf9` (`rgb(253,252,249)`) | `#1e1d1b` |
| `--surface-2` | Muted surface | `#efebe3` | `#272523` |
| `--field` | Input background | `#ffffff` | `#1a1917` |
| `--edge` | Default border | `#2a272321` | `#ffffff17` |
| `--edge-strong` | Strong border | `#2a27233d` | `#ffffff33` |
| `--line-soft` / `--line-mid` | Dividers | `#2a272314` / `#2a272329` | `#ffffff0f` / `#ffffff1f` |
| `--ink` | Primary text | `#2a2723` (`rgb(42,39,35)`) | `#e6e2da` |
| `--ink-2` | Secondary text | `#4d4943` | `#c2bdb3` |
| `--ink-3` | Muted text | `#6e6a62` | `#9a958b` |
| `--ink-4` | Placeholder / faint | `#9e998f` | `#6f6a62` |
| `--accent` / `--focus` | Primary accent & focus | `#3554f5` (fg `#fff`) | `#8ea2ff` (fg `#111`) |
| `--hover` / `--active` | Interactive state bg | `#2a27230a` / `#1111111a` | `#ffffff0b` / `#f5f2ea1f` |
| `--success` | Success (soft) | `#12804a` (`#12804a1f`) | `#5fd99a` |
| `--warning` | Warning (soft) | `#9a6500` (`#9a65001f`) | `#f2c14e` |
| `--danger` | Danger (soft) | `#d4291b` (`#d4291b1a`) | `UNVERIFIED` |

#### Category Pastel Palette Tokens

| Token | Light | Dark | Token | Light | Dark |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--yellow` | `#f6dc84` | `#d9c06a` | `--lavender` | `#d2c9f0` | `#a99fcb` |
| `--mint` | `#aee3c6` | `#86bfa1` | `--magenta` | `#e2b1ec` | `#b98ec4` |
| `--blue` | `#a9b5ef` | `#7f8fd0` | `--orange` | `#f4c79a` | `#cfa074` |
| `--coral` | `#f3b1a8` | `#d08f86` | `--pink` | `#f2c0d6` | `#c99ab0` |
| `--cyan` | `#a8dde3` | `#83b9bf` | `--rose` | `#f1b3cb` | `#c98ca6` |
| `--acid` | `#d6ecaa` | `#a9c27f` | `--tan` | `#e0c7aa` | `#b9a084` |

#### Typography, Radii, Shadows & Breakpoints

| Category | Verified Value |
| :--- | :--- |
| **Sans / Display font** | `"Inter Variable", "Helvetica Neue", Arial, system-ui, sans-serif` (Telegram FA build should pair `Vazirmatn` for `fa` + `Inter` for `en`) |
| **Mono font** | `ui-monospace, "SF Mono", SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace` |
| **Hero `h1`** | `65.59px`, weight `800`, line-height `62.3105px`, letter-spacing `-2.6236px` |
| **Section `h2`** | `24px`, weight `800`, line-height `24px`, letter-spacing `-0.72px` |
| **Body** | `14px`, weight `400`, line-height `20.3px` (`1.45`) |
| **Keycap `<kbd>`** | `10.5px`, weight `700`, line-height `16px`, border `1px solid rgba(42,39,35,0.13)`, radius `3px`, hard shadow `1.5px 1.5px 0px rgba(42,39,35,0.1)` |
| **Border radii** | `--r-sm: 6px`, `--r: 10px`, `--r-lg: 14px`, border width `--bw: 1px` |
| **Shadows (Light)** | `--sh-sm: 0 1px 2px #2a27230f` · `--sh: 0 1px 2px #2a27230d, 0 4px 14px #2a27230f` · `--sh-lg: 0 2px 4px #2a27230d, 0 12px 28px #2a272314` · `--sh-xl: 0 4px 8px #2a27230f, 0 20px 44px #2a27231a` |
| **Shadows (Dark)** | `--sh-sm: 0 1px 2px #0000004d` · `--sh: 0 1px 2px #00000040, 0 6px 18px #00000047` · `--sh-lg: 0 2px 6px #0000004d, 0 14px 32px #00000059` · `--sh-xl: 0 4px 10px #00000052, 0 22px 48px #0006` |
| **Breakpoints (`@media`)** | `UNVERIFIED` (not surfaced by CSS token scan; live inspection ran at `1280px` desktop width). |

### 1.4 Animations & Micro-Interactions

| Element / Token | Observed Specification |
| :--- | :--- |
| **Timing tokens** | `--dur-fast: .12s` · `--dur: .18s` · `--dur-slow: .24s` · `--ease: cubic-bezier(.2, .8, .2, 1)` |
| **Keyframes** | `spin` (`100% { transform: rotate(360deg); }`), `pulse` (`50% { opacity: 0.5; }` for loading/skeleton states) |
| **Universal Drop Zone** | `section.dropzone`, `min-h-[220px]`, `max-w-xl`, radius `14px`, border `1px solid rgba(42,39,35,0.24)`, shadow `--sh`, bg `color-mix(in srgb, var(--yellow) 16%, var(--surface))`. Displays 10 format chips (`Image`, `PDF`, `CSV`, `JSON`, `ZIP`, `Text`, `Audio`, `Video`, `SVG`, `Font`), `Choose file`, and `Paste Ctrl V`. |
| **Command Palette** | `Ctrl+K` modal with active row filled in `--yellow`, `Esc` keycap dismissal. |
| **Card hover / Button press / Slider thumb** | Specific Tailwind utility hover/active transform rules inside bundled chunk: **`UNVERIFIED`**. |
| **Loading state** | Observed `"Loading tool..."` text briefly on heavy tool route (`CSV Studio`) before workspace/drop zone hydrated. |
| **Success / Error states** | Semantic tokens `--success` (`#12804a`), `--warning` (`#9a6500`), `--danger` (`#d4291b`) defined with soft tinted backgrounds; PDF Editor also shows a dismissible tip banner explaining visual text replacement & flattened redaction. |

### 1.5 Settings & Local Storage Controls (`/settings/`)

Single-column flat list (no tabs) with subtitle `"Everything here is stored in this browser only. Nothing is synced or sent anywhere."`:
1. **THEME:** 3 visual swatch cards — `LIGHT` (default), `DARK`, `SYSTEM`.
2. **RECENT FILES:** Toggle (`On` by default) + `Clear` button (stores names, sizes, small thumbnails).
3. **KEEP COPIES OF RECENT FILES:** Toggle (`Off` by default) — caches file copies up to `25 MB` in browser storage.
4. **SIDEBAR:** Toggle (`Expanded` by default) to collapse to icons.
5. **RECENTLY USED TOOLS:** `Clear tool history` button.
6. **LOCAL DATA:** Displays byte usage (e.g., `12.8 KB stored by this app in this browser.`) + `How your data is handled →` + red `Erase all local data` button.
7. **SUPPORT JELLYKIT:** `Buy me a coffee` button.

### 1.6 Shared Components Reused Across Tool Pages

1. `AppShell` (collapsible sidebar + `56px` topbar + `Ctrl+K` palette)
2. `ToolHeaderBar` (category icon + breadcrumb + `Add to favorites` star + `Related` anchor + optional right action slot + `Local` badge)
3. `DropZone` (single or multi-file hidden `<input type="file">`, `Choose file`/`Choose files` CTA, `Ctrl V` paste hint, privacy label, optional secondary action like `Start with a blank page`)
4. `ToolStatusBar` (left live metrics/status + right `Runs in this browser · nothing uploaded`)
5. `ToolInspectorPanel` (right-hand accordion/section sidebar with switches, radios, sliders, number inputs, color pickers)
6. `ToolSeoContent` (3-step how-to, `Why use ...` / competitor comparison table, FAQ `<details>` accordion, `Related tools` grid, `Popular tools` grid)

---

## 2. BRANCHES (شاخه‌ها)

### 2.1 Category Count Discrepancy (Prompt vs. Live Site)

The **552 unique tool total matches**, but live category badges on `jellykit.site` sum to **702 slots** (701 excluding the sponsored `Career` card) because cross-listed tools appear in multiple categories (e.g., `QR Code Generator` appears in Utilities, Business, and Social; `Color Picker` in Design and Developer; `File Inspector` in Files and Security).

| # | Category | Prompt Count | Live `jellykit.site` Count | Live URL | Top / Featured Tools Verified |
| :---: | :--- | :---: | :---: | :--- | :--- |
| 01 | **Images** | 88 | **101** | `/images/` | Photo Editor, Screenshot Studio, Image Compressor |
| 02 | **PDF** | 63 | **64** | `/pdf/` | PDF Editor, PDF Studio, Compress PDF |
| 03 | **Data** | 25 | **38** | `/data/` | CSV Studio, JSON Studio, Mock Data Generator |
| 04 | **Developer** | 91 | **134** | `/developer/` | Color Picker, Regex Tester, Diff Checker |
| 05 | **Text** | 61 | **69** | `/text/` | Markdown Editor, LaTeX Editor, Text Cleaner |
| 06 | **Design** | 33 | **45** | `/design/` | Color Picker, Gradient Generator, Contrast Checker |
| 07 | **Files** | 12 | **17** | `/files/` | File Inspector, ZIP Extractor |
| 08 | **Utilities** | 79 | **91** | `/utilities/` | QR Code Generator, Unit Converter, Compound Interest |
| 09 | **Business** | 23 | **32** | `/business/` | Invoice Generator, Receipt Generator, QR Code Generator |
| 10 | **Social** | 17 | **33** | `/social/` | Social Image Maker, Social Character Counter, Caption Formatter |
| 11 | **Privacy & Security** | 20 | **36** | `/security/` | Password Generator, Unlock PDF, File Inspector |
| 12 | **Media** | 40 | **41** | `/media/` | Audio Inspector, Audio Trimmer, Trim Video |
| — | **Career** *(Sponsored)* | — | **1** | `/career/` | Clave *(external sponsored card; omitted from `/tools/`)* |
| | **Total** | **552** | **702 slots / 552 unique** | `/tools/` | |

### 2.2 Category Page Ordering & Filter Model

- **Ordering on `/tools/`:** Fixed order (`Images → PDF → Data → Developer → Text → Design → Files → Utilities → Business → Social → Security → Media`). No inline search/sort on `/tools/` — relies on anchor jump chips + `Ctrl+K`.
- **Ordering on category pages (`/images/`, `/pdf/`, `/files/`):**
  1. `Featured` (2–3 illustrated cards)
  2. `Popular` (compact row; omitted on small categories like Files)
  3. `All <Category> tools` (flat grid — no topic sub-headings) with inline filter (`Filter 101 tools`), sort toggle (`Recommended`, `Popular`, `Recently used`, `A–Z`), and `"Works with"` chips (e.g., Images: `All`, `Image 90`, `SVG 5`, `PDF 2`; PDF: `All`, `PDF 56`, `Image 1`, `Text 1`, `Markdown 1`, `HTML 1`).

### 2.3 Engines & Tool Families Across All 12 Categories

> **Note on completeness:** Every single tool on `/files/` (17/17) was verified live. For the other 11 categories, representative verified tools from `jellykit.site` homepage, `/tools/`, and category hubs are listed alongside their engine mapping; the full individual enumeration of all 552 slugs was not fully paged via the read-only browser summary (`UNVERIFIED` full slug list).

| Category | Engine / Family | Type | Verified Representative Tools | Key Inputs / Controls / Exports | Likely Client-Side Tech & Phone Limits |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **01 Images (101)** | **Canvas Photo Studio** | Real Studio | Photo Editor, Image Filters, Image Cropper, Image Rotator, Blur & Redact, Pixelate, Remove Watermark from Image | Single image (`accept="image/*,.heic,.avif"`), adjustments/filters/layers/annotations, PNG/JPEG/WebP(/AVIF) export | HTML5 Canvas 2D / OffscreenCanvas + Web Worker. **Phone limit:** 12–48 MP camera photos spike RAM (4 bytes/px RGBA); Jellykit downscales preview & exports full-res. |
| | **Mockup / Framing Engine** | Real Studio | Screenshot Studio, Browser/macOS/Windows/Phone/Laptop Mockup | Single image, frame theme (light/dark), padding, radius, shadow, 3D tilt, canvas presets (`Auto`, `1:1`, `16:9`, `4:3`, `4:5`, `9:16`), PNG/WebP/JPEG | Canvas 2D / DOM-to-Canvas compositing. Fast on phones; 3D tilt CSS/transform export needs HiDPI cap (`<= 2x`). |
| | **Compress / Convert / Resize** | Converter | Image Compressor, Image Optimizer, Image Converter, Image Resizer, Image Dimensions | Quality `1–100`, max dim (`800/1280/1920/2560/4096 px` or original), format (JPEG/WebP/AVIF/original), aspect lock | `canvas.toBlob()` / `OffscreenCanvas` (WASM encoders for AVIF/HEIC if unsupported natively). Safari iOS WebKit lacks AVIF encode in older versions. |
| | **Batch & Grid Pipeline** | Batch Converter | Batch Resize, Batch Converter, Batch Compressor, Image Splitter, Image Combiner, Contact Sheet, Image Watermark | Multi-file input, grid/tile/watermark config, ZIP export | Sequential Canvas queue + `fflate`/`JSZip` in Worker to prevent iOS Safari OOM crashes. |
| | **EXIF / Color Analyzer** | Inspector | Image Metadata, Remove Metadata, Color Extractor, Palette from Image, Image Compare | Binary header parse (lossless JPEG/PNG/WebP strip), slider/diff compare | `DataView` / EXIF parser; zero re-encode for lossless strip. Very fast on phones. |
| **02 PDF (64)** | **Visual PDF Editor & Studio** | Real Studio | PDF Editor, PDF Studio, PDF Viewer | Multi-PDF merge or blank A4 (`595.3×841.9 pt`), 19 annotation/edit/redact tools, page ops, `CropBox` insets, `Export PDF` | `pdf.js` (render + text layer) + `pdf-lib` (object write/crop/rotate/merge) + Worker + IndexedDB recovery copy. **Phone limit:** Rasterizing redacted pages at 200+ DPI multiplies RAM heavily; flatten 1 page at a time. |
| | **Page Structure Pipeline** | Converter | Merge PDF, Split PDF, Extract Pages, Delete Pages, Reorder Pages, Rotate Pages, Duplicate Pages | Drag-and-drop page thumbnails, range strings, every N pages | `pdf-lib` pure binary page tree manipulation. Fast, low RAM on phones. |
| | **Optimize / Security / Convert** | Converter | Compress PDF, Images to PDF, PDF to JPG/Images, PDF to Text, Sign PDF, Protect PDF, Unlock PDF | Compression, passwords, image↔PDF | `pdf-lib` + `pdf.js` + Web Crypto / WASM qpdf-like engine (`UNVERIFIED` exact PDF unlock/compress lib on `jellykit.site`). |
| **03 Data (38)** | **Tabular Data Workbench** | Real Studio | CSV Studio, CSV Analyzer, CSV Cleaner, CSV Charts, Duplicate Row Finder, Missing Value Analyzer, Column Splitter/Merger, Sort & Filter Data | `.csv/.tsv/.txt`, auto delimiter (comma/tab/semicolon/pipe), tabs (`Table`, `Columns`, `Chart`), 6 chart types, undo 8 steps, UTF-8 BOM CSV/TSV/JSON/PNG/SVG | Streaming CSV parser (e.g., PapaParse-style) in Web Worker + virtualized table DOM + SVG/Canvas charts. **Phone limit:** Avoid loading >50 MB raw CSV strings on main thread. |
| | **Structured Tree & Transform** | Studio / Converter | JSON Studio, JSON Formatter/Validator/Viewer/Schema, JSON Diff, JSON⇄CSV, YAML⇄JSON, JSON Flatten/Unflatten | Tabs (`Raw`, `Tree`, `Table`, `Schema`, `YAML`, `CSV`), 2/4/Tab indent, sort keys, JSONL toggle | Native `JSON.parse` + Worker + YAML lib. Virtualize `Tree` nodes for large payloads. |
| **04 Developer (134)** | **Regex & Diff Lab** | Interactive Lab | Regex Tester, Regex Patterns, Diff Checker | Pattern + flags (`g/i/m/s/u/y`), replace mode, 1.5s Worker timeout, cap 5,000 matches (200 shown) | Native JS `RegExp` inside terminable Web Worker (ReDoS guard). Instant on phones. |
| | **Encoders / Decoders / Hashes** | Pure Converter | Base64, URL, HTML, Hex, Binary/ASCII, JWT Decoder, Hash Generator (SHA-1/256/384/512/HMAC) | Text/file input, instant output + copy | Web Crypto API (`crypto.subtle`) + `TextEncoder`. Zero heavy libs needed. |
| | **Formatters / ID / Time** | Converter / Gen | SQL Formatter/Minifier, YAML Formatter, UUID v4/v7, Nano ID, Timestamp Converter | Indentation, dialect, epoch/ISO/timezone | Pure JS AST/regex formatters + `crypto.getRandomValues()`. Instant. |
| **05 Text (69)** | **Document Editors** | Real Studio | Markdown Editor, Markdown Preview, LaTeX Editor | Split editor + sanitized live preview; TeX Live browser PDF compile | Markdown parser + DOMPurify; LaTeX Editor runs WASM TeX Live (`UNVERIFIED` bundle size on `jellykit.site` — very heavy for Telegram Mini Apps on mobile networks; consider lazy-load or exclude from v1). |
| | **Line / Extract / Count Suite** | Pure Utility | Text Cleaner, Text Analyzer, Word/Char Counter, Reading Time, Remove Duplicate/Empty Lines, Sort/Reverse Lines, Extract URLs/Emails/Hashtags | Plain textarea, instant stats/transform, copy | Pure JS string/regex ops. **Persian edge case:** Use `Intl.Segmenter('fa', { granularity: 'word' })` and handle ZWNJ (`\u200c`). |
| **06 Design (45)** | **Color & Contrast Engine** | Interactive Tool | Color Picker, Palette Generator, Contrast Checker | HEX / RGB / HSL / HSV / OKLCH conversion, WCAG 2 contrast | Pure color-space math + CSS live swatches. Instant. |
| | **CSS / Type Generators** | Interactive Tool | Gradient Generator, Shadow Generator, Border Radius, Type Scale, Font Pairing | Linear/radial/conic gradients, layered box-shadows, per-corner radius, copy CSS | Pure JS state → inline CSS preview + CSS snippet copy. Instant. |
| **07 Files (17)** *(all 17 verified)* | **Archive & Batch ZIP** | Converter / Batch | ZIP Creator, ZIP Extractor, Archive Browser, Batch Image Processor, Batch Rename, Contact Sheet | Multi-file/folder drop, selective extract, pattern rename, ZIP export | `fflate` (tiny, streaming) or `JSZip` in Worker. **Phone limit:** Avoid holding huge uncompressed ZIPs entirely in RAM. |
| | **Binary Inspector & Hash** | Inspector | File Inspector, File Type Detector, Hex Viewer, MIME Type Lookup, File Hash / Checksum, Duplicate File Finder, File Compare, File Size Analyzer, Folder Overview | Magic-byte sniff, hex+ASCII view, SHA-1/256/384/512 | `File.slice()` chunked reads + `DataView` + `crypto.subtle`. Chunking keeps RAM tiny even on 500 MB files. |
| | **File Crypto** | Converter | Encrypt File, Decrypt File | Password → AES-256-GCM `.enc` file | Web Crypto API (PBKDF2 + AES-GCM). Fast & native on phones. |
| **08 Utilities (91)** | **QR & Code Generator** | Live Generator | QR Code Generator, Wi-Fi QR, Contact QR (vCard), Barcode Generator, QR Code Scanner | 8 QR content types, ECC `L/M/Q/H`, colors, quiet zone `0–10`, PNG scale `4–40`, round dots, SVG/PNG | Pure JS QR matrix encoder → SVG/Canvas. Instant. |
| | **Calculators & Unit Converters** | Pure Calculator | Scientific Calculator Pro, Unit Converter (Length/Weight/Temp/Speed/Area), Compound Interest, Unix Timestamp, Aspect Ratio Calculator | Numeric inputs, instant computed tables/history | Pure JS math + `Intl.NumberFormat`. Add Jalali/Shamsi date & Toman/Rial awareness in FA build if desired. |
| **09 Business (32)** | **PDF Document Builders** | Real Studio | Invoice Generator, Receipt Generator, Simple Bill, Expense Report, Packing Slip, Quote/Estimate, Purchase Order, Proforma, Credit Note, Timesheet to Invoice | 3-column live editor (`Classic`/`Modern`/`Minimal`), 150+ currencies, 13 locale formats, tax presets, logo/signature/QR, `Save`/`Print`/`PDF` | HTML/CSS template + vector PDF generator (`pdf-lib` or print stylesheet). **Persian RTL risk:** Standard `pdf-lib` does **not** shape Arabic/Persian ligatures without `fontkit` + HarfBuzz/canvas/print-to-PDF! |
| | **Margin & Finance Math** | Pure Calculator | Profit Margin, Markup, Break-even Calculator | Cost/price/units inputs | Pure JS arithmetic. Instant. |
| **10 Social (33)** | **Platform Canvas Presets** | Studio / Preset | Social Image Maker, Social Image Resizer, Instagram Post (`1080×1080`), Story (`1080×1920`), X Post (`1600×900`), X Header (`1500×500`), LinkedIn Post (`1200×627`), Banner (`1584×396`), YT Thumbnail (`1280×720`), YT Banner (`2560×1440`), OG Image (`1200×630`), Profile Picture Maker | Safe-area overlays, background/photo/headline, PNG/JPG export | Shared Canvas 2D template engine parameterized by `(width, height, safeAreaRect)`. |
| | **Caption & Limit Helpers** | Pure Utility | Social Character Counter, Caption Formatter, Line Break Formatter | Live platform limits (X, IG, LinkedIn, TikTok, YouTube, SEO, SMS), IG blank-line preservation | Pure JS string transforms. Instant. |
| **11 Security (36)** | **Generators & Privacy** | Utility / Engine | Password Generator, Unlock PDF, Remove Metadata, Redact PDF, Encrypt/Decrypt File, File Hash, JWT Decoder | `crypto.getRandomValues()`, lossless EXIF strip, AES-256-GCM | Native Web Crypto API + shared engines from Files/PDF/Images/Dev. |
| **12 Media (41)** | **Web Audio DSP Suite** | Real Studio | Audio Trimmer, Audio Inspector, Waveform Viewer, Change Volume, Fade In/Out, Speed/Tempo/Pitch, Reverse, Normalize, Remove Silence, Audio Spectrogram | `audio/*, video/*` decode, waveform drag-select, start/end, fade `0–10s`, vol `−24` to `+12 dB`, mix to mono, 16-bit `WAV` export | Web Audio API (`AudioContext.decodeAudioData`) + Canvas waveform + pure JS RIFF/WAV encoder. **Phone limit:** Long audio (>30 min) expands to huge Float32 PCM buffers; warn above ~200 MB decoded RAM. |
| | **Video Frame / Trim** | Converter | Trim Video, Extract Audio from Video, Video frames, GIF maker *(cross-referenced)* | Browser-decodable MP4/WebM/MOV/MKV | `<video>` + Canvas capture / `MediaRecorder` / `ffmpeg.wasm` (`UNVERIFIED` which engine `jellykit.site` loads). **Phone limit:** `ffmpeg.wasm` fails without COOP/COEP headers (`SharedArrayBuffer`) and is 25–30 MB+. |

---

## 3. TOOL PAGE ANATOMY (10 Representative Tools)

All 10 tools share the `AppShell`, `ToolHeaderBar`, `ToolStatusBar`, and `ToolSeoContent` (3-step guide + FAQ + Related/Popular grids). Below are the **exact live-verified differences** per tool.

| # | Tool & Live URL | Empty State & Inputs | Live Workspace Layout & Exact Controls | Export / Shortcuts / Key FAQ |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Photo Editor**<br>`/tools/photo-editor/` | Drop zone (`Drop a photo to edit`). Accepts `image/*,.heic,.avif` (`multiple=false`). **No sample button.** | **Loaded workspace `UNVERIFIED` (gated by upload).** Page copy specifies: crop, rotate, flip, straighten, perspective; exposure/brightness/contrast/highlights/shadows/saturation/vibrance/temperature/tint/sharpness/vignette/grain; 1-tap filters; text, rect, ellipse, arrow, line, brush, eraser; layers + opacity; frames/borders. | PNG, JPEG, WebP (AVIF if supported). JPEG turns alpha white. Full-res export from lighter preview. Shortcuts: `Ctrl K`, `Ctrl V`. |
| **2** | **Screenshot Studio**<br>`/tools/screenshot-studio/` | Drop zone (`Drop or paste a screenshot`). Accepts `image/*` (`multiple=false`). **No sample button.** | **Loaded workspace `UNVERIFIED` (gated by upload).** Page copy specifies: solid/gradient bg; padding, rounded corners, shadow, 3D tilt; frames (`None`, browser, macOS, Windows, phone, laptop — light/dark); canvas presets (`Auto`, `1:1`, `16:9`, `4:3`, `4:5`, `9:16`); arrows, text, highlights, blur, pixelate, box-out. | PNG, WebP, JPEG at full resolution. Shortcuts: `Ctrl K`, `Ctrl V`. |
| **3** | **Image Compressor**<br>`/tools/image-compress/` | Drop zone (`Drop an image to compress`). Accepts `image/*` (`multiple=false`). Notes Batch Images for multiple. | **Loaded workspace `UNVERIFIED` (gated by upload).** Page copy specifies: format (`JPEG`, `WebP`, `AVIF`, or original), quality range **`1–100`** (example mentions `75`), max dim presets (`800`, `1280`, `1920`, `2560`, `4096 px`, or original), live before/after preview + size readout. | Re-encodes and strips EXIF/GPS. Shortcuts: `Ctrl K`, `Ctrl V`. |
| **4** | **PDF Editor**<br>`/tools/pdf-editor/` | Dismissible tip banner + drop zone (`application/pdf,.pdf`, `multiple=true`) + **`Start with a blank page`** button. | **Verified live (blank A4):** Top menus (`File`, `Edit`, `View`, `Page`, `Help`, Undo/Redo, Zoom out, `75%` reset, Zoom in, Fit width/page, Search). **19-tool bar:** Select, Edit text, Add text, Pen, Highlighter, Eraser, Highlight area, Underline, Strikethrough, Rect, Ellipse, Line, Arrow, Comment, Link, Redact, Insert image, Add signature, Upload signature. Left `Pages · 1` sidebar (`Rotate L/R`, `Delete`, `Insert blank`, `Add pages from PDF…`). Right **Inspector:** `595.3 × 841.9 pt (210 × 297 mm)`, Rotation `0°`, **CropBox** `Top/Bottom` (`0`, min `0`, max `421`), `Left/Right` (`0`, min `0`, max `298`), `Apply to all pages`, `Reset`, `Header/footer/page numbers…`, `Properties & metadata…`. Status bar: Prev/Next, `Page 1 of 1`, `Zoom 75%`, `Recovery copy on` toggle. | `Export PDF` (background worker; redacted pages flattened to images). Shortcuts: `Ctrl K`, `Ctrl V`. 10 FAQs incl. legal signature & permanent redaction. |
| **5** | **CSV Studio**<br>`/tools/csv-studio/` | Drop zone (`Drop a CSV or TSV file`). Accepts `.csv,.tsv,.txt,text/csv,text/tab-separated-values`. **No sample button.** | **Loaded workspace `UNVERIFIED` (gated by upload).** Page copy specifies: tabs (`Table`, `Columns`, `Chart`), auto delimiter (comma/tab/semicolon/pipe), header toggle, cleaning (trim, dedupe, remove empty rows/cols, regex find/replace, rename, case, type convert, fill missing, split/merge cols), 6 charts (bar, line, area, histogram, scatter, pie) + aggregations (`count/sum/avg/min/max`). Virtualized table in Worker. | CSV/TSV (UTF-8 with BOM for Excel), JSON (filtered rows optional), Charts as PNG/SVG. Shortcuts: `Ctrl K`, `Ctrl V`, `Ctrl/⌘+Z` (8 steps). |
| **6** | **JSON Studio**<br>`/tools/json-studio/` | Empty textarea (`"Paste JSON here, drop a .json file, or press ⌘O"`). **`Sample` button** available; `Copy`, `Export`, `Beautify`, `Minify` disabled until loaded. | **Verified live:** Split workspace. Left: view tabs (`Raw` default, `Tree`, `Table`, `Schema`, `YAML`, `CSV`), `Open`, `Sample`, line-numbered textarea. Right: `Document` status (`No document yet.`) + `Formatting` radios (`2 spaces` default, `4 spaces`, `Tab`), switches (`Sort keys alphabetically` off, `JSON Lines` off), `Beautify` & `Minify` buttons. | `Export` button in header (menu contents **`UNVERIFIED`** in empty state). Shortcuts: `Ctrl K`, `⌘O`. |
| **7** | **Regex Tester**<br>`/tools/regex-tester/` | **Pre-loaded sample:** `/([\w.]+)@([\w.]+\.\w+)/g` against 145-char 3-line text (`ada@example.com`, `grace.hopper@navy.mil`). | **Verified live:** Left column: pattern bar, flag toggles (`g` on; `i`, `m`, `s`, `u`, `y` off), `Copy regex literal`, `Replace` switch (off), `Test string` (`Open file`, `Clear`, textarea). Right sidebar: `Matches (2)` with spans & capture groups (`$1`, `$2`), collapsed `Pattern library` (16 presets per page copy) & `Cheatsheet`. Status: `2 matches · 0.1 ms`. | Copy regex literal (and replacement text when enabled; no file download). Worker timeout `1.5s`; cap 5,000 matches (200 displayed). Shortcut: `Ctrl K`. |
| **8** | **Invoice Generator**<br>`/tools/invoice-generator/` | **Pre-loaded sample:** `INV-2026-001`, 3 items (`Website design` 1×2400, `Logo` 1×900, `Hosting` 12×15), Subtotal `$3,480.00`, Tax `8.5%` (`$295.80`), Total `$3,775.80`. | **Verified live (3 columns):** Header actions: `New`, `Save`, `Print`, `PDF`. Left: `Line items` cards (move up/down, duplicate, save item, remove, qty, price, total), `+ Add item`. Center: live rendered preview. Right panel: `Document` (terms `Due on receipt`/`Net 7`–`Net 90`, `Net 14` default; 150+ currencies, `USD` default; 13 locale formats; status stamp `None`/`Paid`/`Unpaid`/`Partially paid`/`Overdue`; Paper `Letter` default / `A4`), `Look` (`Classic` default / `Modern` / `Minimal`, accent `#ffd84d`, `Add logo`), `From`, `Bill to` (`Save client`), `Tax & discount` (presets: `No tax`, `GST 18%`, `IGST 18%`, `VAT 20%`, `Sales tax 8.5%`; `%`/`Amount` discount), `Payment` (QR `None`/`UPI`/`Pay link`), collapsed `More fields`/`Signature`/`Saved invoices (0)`. | `PDF` (local download), `Print`, `Save` (browser storage). Shortcut: `Ctrl K`. |
| **9** | **QR Code Generator**<br>`/tools/qr-generator/` | **Pre-loaded sample:** `https://example.com` (`Version 2 · 25×25 modules · 19 bytes`). | **Verified live (split):** Header actions: `Copy content`, `SVG`, `PNG`. Center: live QR card. Right: `Content` type select (`Link` default, `Text`, `Wi-Fi`, `Email`, `Phone`, `SMS`, `Contact`, `Location`) + URL input; `Style` ECC radios (`L`, `M` default, `Q`, `H`), FG `#111111`, BG `#ffffff`, **Quiet zone slider** `0–10` step `1` (default `4` modules), **PNG size slider** `4–40` step `1` (default `16`, `528px`), `Round dots` checkbox (off). | `SVG` (vector), `PNG` (sized by slider), `Copy content`. Shortcut: `Ctrl K`. |
| **10** | **Audio Trimmer**<br>`/tools/audio-trimmer/` | Drop zone (`Drop an audio file`). Accepts `audio/*,video/*,.mp3,.wav,.flac,.ogg,.m4a,.aac,.opus,.mp4,.webm,.mov,.mkv`. **No sample button.** | **Loaded workspace `UNVERIFIED` (gated by upload).** Page copy specifies: interactive waveform drag-to-select, start/end (seconds or `mm:ss`), fade in/out (up to `10s` each), volume (`−24` to `+12 dB`), mix to mono. | 16-bit `WAV` (`<name>-trim.wav`) at source sample rate. Shortcuts: `Ctrl K`, `Ctrl V`, `Space` (play selection). |

---

## 4. REBUILD MAP (Vanilla-JS Telegram Mini App, Persian/English)

### 4.1 Proposed File / Module Structure (No Build Step)

Use native ES Modules (`<script type="module">`) with zero bundler, lazy-loaded per route/engine so initial Telegram WebView load stays `< 80 KB` gzipped.

```text
/miniapp/
├── index.html                  # Shell + Telegram WebApp SDK + theme/RTL boot script
├── manifest/
│   ├── catalog.json            # Single source of truth (bot buttons <-> Mini App routes)
│   └── i18n/
│       ├── fa.json             # Persian UI strings + tool names + RTL copy
│       └── en.json             # English UI strings + tool names
├── css/
│   ├── tokens.css              # Jellykit tokens + Telegram themeParams bridge + RTL rules
│   ├── shell.css               # Mobile-first header, bottom nav / drawer, Ctrl+K sheet
│   └── tool-ui.css             # DropZone, Inspector, Tabs, Sliders, StatusBar, Toast
├── js/
│   ├── app.js                  # Boot: tg.ready(), tg.expand(), hash router, theme/locale
│   ├── router.js               # #/ , #/tools , #/cat/:slug , #/t/:slug?startapp=...
│   ├── i18n.js                 # t(key), dir="rtl"|"ltr", Persian/Latin digit formatter
│   ├── store.js                # localStorage + IndexedDB (favorites, recents, drafts, settings)
│   ├── tg-bridge.js            # MainButton, BackButton, HapticFeedback, Share/Download
│   ├── ui/
│   │   ├── command-palette.js  # Fuzzy bilingual search (EN + FA keywords)
│   │   ├── dropzone.js         # File picker + clipboard paste + Telegram start params
│   │   └── statusbar.js        # Live metrics + local-only badge
│   ├── engines/                # Shared lazy-loaded engines (power dozens of tools each)
│   │   ├── image-canvas.js     # Photo Editor, Crop, Rotate, Filters, Redact, Compress, Mockup
│   │   ├── pdf-engine.js       # Wrapper over vendored pdf-lib + pdf.js Worker
│   │   ├── data-csv.js         # Streaming CSV/TSV parser + virtual table + SVG charts
│   │   ├── json-studio.js      # JSON/YAML/CSV/Schema converter + tree view
│   │   ├── text-regex.js       # RegExp Worker (1.5s timeout), counters (Intl.Segmenter fa)
│   │   ├── file-tools.js       # Magic bytes, Hex viewer (chunked), SHA/AES (Web Crypto), ZIP
│   │   ├── design-css.js       # Color converter, WCAG contrast, gradients, shadows
│   │   ├── doc-invoice.js      # Invoice/Receipt HTML templates + RTL-safe PDF export
│   │   ├── qr-barcode.js       # Pure JS QR SVG/PNG encoder
│   │   └── audio-dsp.js        # Web Audio decode, waveform, trim/fade/vol, WAV encoder
│   └── tools/
│       └── registry.js         # Maps slug -> { engine, preset, accept, defaultConfig }
├── workers/
│   ├── regex.worker.js         # Terminable ReDoS-safe RegExp runner
│   ├── csv.worker.js           # Background CSV parse/sort/filter/profile
│   └── pdf.worker.js           # Background PDF export / flatten
└── vendor/                     # Self-hosted, pinned ESM/UMD builds (no external CDN flakiness)
    ├── pdf-lib.min.mjs
    ├── pdf.min.mjs + worker
    ├── fflate.min.mjs
    └── fonts/Vazirmatn-Variable.woff2
```

### 4.2 Shared Catalog Manifest Schema (Bot Buttons ↔ Mini App Routes)

One `catalog.json` drives both the **Telegram Bot inline keyboards** (Python/Node backend) and the **Mini App router + search palette**:

```json
{
  "version": "1.0.0",
  "bot_username": "YourToolboxBot",
  "categories": [
    {
      "slug": "images",
      "colorToken": "--coral",
      "order": 1,
      "label": { "en": "Images", "fa": "تصاویر" },
      "featured": ["photo-editor", "screenshot-studio", "image-compress"]
    }
  ],
  "tools": [
    {
      "slug": "image-compress",
      "category": "images",
      "crossCategories": [],
      "engine": "image-canvas",
      "preset": "compress",
      "tier": "wave-1",
      "type": "converter",
      "accept": ["image/*"],
      "multiple": false,
      "botCallback": "t:image-compress",
      "startParam": "tool_image-compress",
      "label": { "en": "Image Compressor", "fa": "فشرده‌ساز تصویر" },
      "summary": {
        "en": "Shrink JPG/PNG/WebP with live quality preview",
        "fa": "کاهش حجم تصویر با پیش‌نمایش زنده کیفیت"
      },
      "keywords": ["compress", "shrink", "optimize", "فشرده", "حجم", "عکس"],
      "defaults": { "format": "image/webp", "quality": 75, "maxDim": 1920 }
    }
  ]
}
```

**Deep-link mapping:** Bot button opens `https://t.me/<bot_username>?startapp=tool_<slug>` → Mini App reads `Telegram.WebApp.initDataUnsafe.start_param` → strips `tool_` → routes straight to `#/t/<slug>`.

### 4.3 Build Order in Waves & Acceptance Tests

| Wave | Scope | Shared Engines Delivered | Acceptance Tests (Pass Criteria) |
| :--- | :--- | :--- | :--- |
| **Wave 0: Core Shell & Bilingual System** | `index.html`, `tokens.css`, `i18n.js` (`fa`/`en`), `tg-bridge.js`, `router.js`, `command-palette.js`, `store.js`, `catalog.json` | App shell, RTL/LTR switch, Telegram theme sync, search, favorites, recents | 1. Toggling `fa`↔`en` flips `dir="rtl"`/`ltr` and loads `Vazirmatn` without layout shift.<br>2. `BackButton` pops route cleanly; closes Mini App only at root.<br>3. Searching `"فشرده"` or `"compress"` returns `Image Compressor` in `< 20 ms`. |
| **Wave 1: High-Impact Zero-Dependency Tools** | Text counters, Line cleaner, Regex Tester, JSON Studio, Color/Gradient/Contrast, QR Generator, Password/Hash/Base64/UUID, Unit/Business calculators | `text-regex.js`, `json-studio.js`, `design-css.js`, `qr-barcode.js`, Web Crypto utils | 1. Catastrophic regex `(a+)+$` times out at `1.5s` inside Worker without freezing UI.<br>2. QR renders `Version 2 · 25×25` for `https://example.com` and exports valid SVG + `528px` PNG.<br>3. Word counter treats Persian ZWNJ words properly via `Intl.Segmenter('fa')`. |
| **Wave 2: Canvas Images & Social Studio** | Image Compressor, Converter, Resizer, Cropper, Rotator, Metadata strip, Photo Editor, Screenshot Studio, 12 Social presets, Batch ZIP | `image-canvas.js`, `fflate` ZIP wrapper | 1. 12 MP iPhone photo compresses to WebP quality `75` without crashing WebView.<br>2. JPEG metadata strip leaves zero GPS/EXIF tags verified via Inspector.<br>3. Batch 20 images exports single downloadable `.zip`. |
| **Wave 3: Files, Crypto & Data Studio** | All 17 Files tools (Inspector, Hex, Hash, ZIP, Encrypt/Decrypt AES-256-GCM) + CSV Studio | `file-tools.js`, `data-csv.js` | 1. Hex viewer opens a 100 MB file smoothly using `File.slice()` chunking (`< 20 MB` JS heap).<br>2. `.enc` file encrypted with AES-256-GCM decrypts byte-identically.<br>3. CSV Studio auto-detects comma/tab/semicolon/pipe & exports UTF-8 BOM CSV. |
| **Wave 4: PDF Suite & Business Docs** | PDF Viewer, Merge, Split, Extract/Delete/Reorder/Rotate, Images→PDF, PDF Editor (annotations, signature, crop, redact), Invoice/Receipt Generator | `pdf-engine.js`, `doc-invoice.js` | 1. Blank A4 (`595.3×841.9 pt`) annotates, crops, and exports valid PDF.<br>2. Persian invoice PDF renders connected RTL ligatures properly (no broken/reversed glyphs).<br>3. Redacted page flattens to image with zero selectable underlying text. |
| **Wave 5: Media DSP & Optional Heavy Add-ons** | Audio Inspector, Audio Trimmer, Volume, Fade, Reverse, Normalize, Video frame capture | `audio-dsp.js` *(defer `ffmpeg.wasm` & TeX Live behind explicit opt-in)* | 1. Audio Trimmer decodes MP3/M4A/OGG, applies fade & dB gain, exports valid 16-bit `<name>-trim.wav`.<br>2. Files exceeding safe decoded PCM budget display graceful warning instead of crashing WebView. |

### 4.4 Critical Risks & Mitigations (Phone / Persian RTL / Telegram WebApp)

| Risk Category | Concrete Failure Mode | Mitigation Strategy |
| :--- | :--- | :--- |
| **Telegram Downloads** | `a[download]` blob URLs silently fail inside iOS/Android Telegram in-app WebViews | Use `Telegram.WebApp.downloadFile()` (Bot API 8.0+) when URL is available, otherwise offer Web Share API (`navigator.share({ files })`), or route bytes through a temporary zero-retention bot-send endpoint *only* with explicit user opt-in (keep local default!). |
| **Persian RTL & BiDi** | Technical inputs (URLs, JSON, Regex, Hex, IBAN, phone numbers, CSS code, invoice numbers) scramble when placed inside `dir="rtl"` | Apply `dir="ltr"; unicode-bidi: isolate;` on all code, JSON, regex, hex, numeric input, and URL containers. Use logical CSS properties (`margin-inline-start`, `border-inline-end`, `inset-inline`) everywhere instead of `left`/`right`. |
| **Persian PDF Shaping** | Standard `pdf-lib` + default Helvetica/standard fonts render **disconnected, reversed Persian glyphs** | Never use built-in PDF fonts for Persian. Either render invoice/document HTML→Canvas (`html-to-image` / SVG `foreignObject` with `Vazirmatn` loaded)→embed PNG in `pdf-lib`, or use a HarfBuzz/arabic-reshaper WASM shaper before embedding `Vazirmatn` TTF. |
| **Memory / OOM on Phones** | iOS WKWebView kills tabs exceeding ~300–500 MB RAM (large 48 MP photos, multi-page 200 DPI PDF redaction, 1-hour WAV decode) | Process batch items **sequentially** (never `Promise.all` over 20 canvases), immediately call `canvas.width = 0; canvas.height = 0` and `URL.revokeObjectURL()`, use `File.slice()` for Hex/Hash, downscale Photo Editor preview while keeping export at full res. |
| **SharedArrayBuffer / WASM** | `ffmpeg.wasm` multithreading requires COOP/COEP headers that can break third-party embeds | Skip `ffmpeg.wasm` in Wave 1–4. Use native Web Audio API for audio tools and `<video>` + Canvas for video frames/thumbnails; if adding `ffmpeg.wasm` later, use single-threaded core loaded lazily on demand. |
| **Viewport & Soft Keyboard** | `100vh` shifts violently inside Telegram WebView when mobile keyboard opens | Bind layout height to `var(--tg-viewport-stable-height, 100dvh)` and add `env(safe-area-inset-bottom)` padding to bottom status bars. |
| **Persistence Quota** | Telegram WebView may clear `localStorage`/IndexedDB aggressively; desktop Jellykit allows 25 MB cached copies | Cap recent-file caches aggressively (`<= 5 MB` or disabled by default on mobile) and store tiny settings/favorites in `Telegram.WebApp.CloudStorage` (optional, < 4 KB per key) so preferences survive device switches. |
