# Anjamino coverage matrix — Jellykit 552 tools

Every Jellykit tool mapped to exactly one of: **existing** (engine already in the bot/worker),
**new-engine:<family>** (to build), **mini-app** (visual surface, Phase 2), **excluded:<reason>**.

## Summary (v1.1 recount, 2026-12-19)

Recounted against the live gateway (revision 21), the 229 instant tools in
`tgcloud/lib/instant.js`, and the 113 worker engines in `worker-pack1`.
Original classification is kept for history; **v1 status** is the current truth.

- Total tools: **552** (rows verified by script)
- Implemented in the bot: **513**
- Mini App surfaces (Phase 2): **15**
- Excluded (device capture, hardware, timers, code execution, network proxy): **13**
- Secure local-only (secrets never collected/delivered via Telegram chat; guidance only): **11**
- Pending (not yet built): **0**
- Engine families (original mapping): **155**

## Image tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `photo-editor` | Photo Editor | mini-app | image.editor | mini-app |
| `screenshot-studio` | Screenshot Studio | mini-app | image.studio | mini-app |
| `image-compress` | Image Compressor | existing | image.optimize | implemented |
| `image-convert` | Image Converter | existing | image.datetime | implemented |
| `image-resize` | Image Resizer | existing | image.transform | implemented |
| `image-crop` | Image Cropper | existing | image.transform | implemented |
| `image-rotate` | Image Rotator | existing | image.transform | implemented |
| `image-metadata` | Image Metadata | existing | image.inspect | implemented |
| `remove-metadata` | Remove Metadata | existing | image.inspect | implemented |
| `image-optimizer` | Image Optimizer | existing | image.datetime | implemented |
| `batch-resize` | Batch Resize | existing | image.transform | implemented |
| `batch-convert` | Batch Converter | existing | image.general | implemented |
| `batch-compress` | Batch Compressor | existing | image.optimize | implemented |
| `image-redact` | Blur & Redact | new-engine:image | image.redact | implemented |
| `image-pixelate` | Pixelate | new-engine:image | image.effects | implemented |
| `image-split` | Image Splitter | new-engine:image | image.organize | implemented |
| `image-combine` | Image Combiner | new-engine:image | image.combine | implemented |
| `contact-sheet` | Contact Sheet | new-engine:image | image.general | implemented |
| `color-extractor` | Color Extractor | new-engine:design | design.extract | implemented |
| `image-palette` | Palette from Image | mini-app | image.color | implemented |
| `image-dimensions` | Image Dimensions | existing | image.inspect | implemented |
| `image-compare` | Image Compare | new-engine:image | image.inspect | implemented |
| `image-watermark` | Image Watermark | existing | image.annotate | implemented |
| `image-watermark-remover` | Remove Watermark from Image | new-engine:image | image.annotate | implemented |
| `image-filters` | Image Filters | new-engine:image | image.effects | implemented |
| `image-effects` | Image Effects | new-engine:image | image.effects | implemented |
| `grayscale-image` | Grayscale Image | new-engine:image | image.datetime | implemented |
| `sepia-filter` | Sepia Filter | new-engine:image | image.effects | implemented |
| `invert-image` | Invert Colors | new-engine:image | image.datetime | implemented |
| `duotone-generator` | Duotone Effect | new-engine:image | image.effects | implemented |
| `posterize-image` | Posterize Image | new-engine:image | image.effects | implemented |
| `threshold-image` | Black & White Threshold | new-engine:image | image.effects | implemented |
| `emboss-image` | Emboss Effect | new-engine:image | image.effects | implemented |
| `edge-detection` | Edge Detection | new-engine:image | image.effects | implemented |
| `photo-to-sketch` | Photo to Pencil Sketch | new-engine:image | image.effects | implemented |
| `halftone-generator` | Halftone Generator | new-engine:image | image.effects | implemented |
| `pixel-art-maker` | Pixelate Image | mini-app | image.general | implemented |
| `colorize-image` | Colorize Image | new-engine:image | image.color | implemented |
| `vignette-effect` | Vignette | new-engine:image | image.effects | implemented |
| `film-grain` | Film Grain | new-engine:image | image.effects | implemented |
| `blur-image` | Blur Image | new-engine:image | image.effects | implemented |
| `sharpen-image` | Sharpen Image | new-engine:image | image.effects | implemented |
| `gamma-correction` | Gamma Correction | new-engine:image | image.effects | implemented |
| `hue-shift` | Hue Shift | new-engine:image | image.effects | implemented |
| `solarize-image` | Solarize | new-engine:image | image.effects | implemented |
| `image-color-blindness` | Color Blindness Check (Image) | new-engine:image | image.color | implemented |
| `image-viewer` | Image Viewer | mini-app | image.datetime | mini-app |
| `image-transform` | Rotate, Flip & Crop (Batch) | existing | image.datetime | implemented |
| `image-flip` | Image Flipper | existing | image.transform | implemented |
| `batch-rotate` | Batch Rotate | existing | image.transform | implemented |
| `batch-crop` | Batch Crop to Ratio | existing | image.transform | implemented |
| `image-border` | Add Border & Frame | new-engine:image | image.frame | implemented |
| `rounded-corners` | Rounded Corners | new-engine:image | image.general | implemented |
| `circle-crop` | Circle Crop | new-engine:image | image.transform | implemented |
| `screenshot-stitch-vertical` | Stitch Screenshots (Vertical) | mini-app | image.combine | implemented |
| `screenshot-stitch-horizontal` | Stitch Images (Side by Side) | mini-app | image.combine | implemented |
| `browser-mockup` | Browser Mockup | mini-app | image.mockup | implemented |
| `macos-window-frame` | macOS Window Frame | new-engine:image | image.frame | implemented |
| `windows-window-frame` | Windows Window Frame | new-engine:image | image.frame | implemented |
| `phone-mockup` | Phone Mockup | mini-app | image.mockup | implemented |
| `laptop-mockup` | Laptop Mockup | mini-app | image.mockup | implemented |
| `jpg-to-png` | JPG to PNG | existing | image.general | implemented |
| `heic-to-jpg` | HEIC to JPG | existing | image.general | implemented |
| `png-to-jpg` | PNG to JPG | existing | image.general | implemented |
| `jpg-to-webp` | JPG to WebP | existing | image.general | implemented |
| `png-to-webp` | PNG to WebP | existing | image.general | implemented |
| `webp-to-jpg` | WebP to JPG | existing | image.general | implemented |
| `webp-to-png` | WebP to PNG | existing | image.general | implemented |
| `avif-to-jpg` | AVIF to JPG | existing | image.general | implemented |
| `avif-to-png` | AVIF to PNG | existing | image.general | implemented |
| `bmp-to-png` | BMP to PNG | existing | image.general | implemented |
| `gif-to-png` | GIF to PNG | existing | image.gif | implemented |
| `gif-maker` | GIF Maker | mini-app | image.gif | implemented |
| `favicon-generator` | Favicon Generator | new-engine:image | image.icon | implemented |
| `text-favicon` | Letter / Emoji Favicon | new-engine:image | image.icon | implemented |
| `image-to-ico` | Image to ICO | new-engine:image | image.datetime | implemented |
| `app-icon-generator` | App Icon Generator | new-engine:image | image.generate | implemented |
| `remove-background` | Remove Solid Background | new-engine:image | image.background | implemented |
| `remove-white-background` | Remove White Background | new-engine:image | image.background | implemented |
| `signature-extractor` | Signature Extractor | new-engine:image | image.extract | implemented |
| `green-screen-remover` | Green Screen Remover | new-engine:image | image.general | implemented |
| `meme-generator` | Meme Generator | mini-app | image.annotate | implemented |
| `add-caption` | Add Caption to Image | new-engine:image | image.social | implemented |
| `add-text-to-image` | Add Text to Image | new-engine:image | image.datetime | implemented |
| `image-to-ascii` | Image to ASCII Art | new-engine:image | image.effects | implemented |
| `sprite-sheet-generator` | Sprite Sheet Generator | new-engine:image | image.generate | implemented |
| `placeholder-image` | Placeholder Image Generator | new-engine:image | image.datetime | implemented |
| `image-to-base64` | Image to Base64 | new-engine:image | image.encode | implemented |
## PDF tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `images-to-pdf` | Images to PDF | new-engine:pdf | pdf.datetime | implemented |
| `pdf-editor` | PDF Editor | mini-app | pdf.editor | mini-app |
| `pdf-studio` | PDF Studio | mini-app | pdf.studio | mini-app |
| `pdf-viewer` | PDF Viewer | new-engine:pdf | pdf.viewer | mini-app |
| `pdf-compress` | Compress PDF | existing | pdf.optimize | implemented |
| `pdf-merge` | Merge PDF | new-engine:pdf | pdf.organize | implemented |
| `pdf-split` | Split PDF | new-engine:pdf | pdf.organize | implemented |
| `pdf-extract` | Extract Pages | new-engine:pdf | pdf.extract | implemented |
| `pdf-delete-pages` | Delete Pages | new-engine:pdf | pdf.datetime | implemented |
| `pdf-reorder` | Reorder Pages | new-engine:pdf | pdf.general | implemented |
| `pdf-rotate` | Rotate Pages | new-engine:pdf | pdf.transform | implemented |
| `pdf-duplicate` | Duplicate Pages | new-engine:pdf | pdf.general | implemented |
| `pdf-reverse` | Reverse Pages | new-engine:pdf | pdf.general | implemented |
| `pdf-organizer` | Page Organizer | new-engine:pdf | pdf.general | mini-app |
| `pdf-annotate` | PDF Annotator | new-engine:pdf | pdf.annotate | mini-app |
| `pdf-sign` | Sign PDF | new-engine:pdf | pdf.sign | implemented |
| `pdf-to-images` | PDF to Images | existing | pdf.datetime | implemented |
| `pdf-to-text` | PDF to Text | existing | pdf.general | implemented |
| `pdf-inspector` | PDF Metadata | new-engine:pdf | pdf.general | implemented |
| `pdf-remove-metadata` | Remove PDF Metadata | new-engine:pdf | pdf.inspect | implemented |
| `pdf-size-analyzer` | PDF Size Analyzer | new-engine:pdf | pdf.general | implemented |
| `pdf-watermark` | Add Watermark | existing | pdf.annotate | implemented |
| `pdf-watermark-remover` | Remove PDF Watermark | new-engine:pdf | pdf.annotate | implemented |
| `pdf-page-numbers` | Add Page Numbers | new-engine:pdf | pdf.datetime | implemented |
| `pdf-images` | Extract PDF Images | new-engine:pdf | pdf.datetime | implemented |
| `pdf-screenshot` | PDF Screenshot | mini-app | pdf.general | implemented |
| `pdf-delete-blank` | Remove Pages by Range | new-engine:pdf | pdf.general | implemented |
| `pdf-compare` | Compare PDFs | new-engine:pdf | pdf.inspect | implemented |
| `pdf-redact` | Redact PDF (secure) | new-engine:pdf | pdf.redact | implemented |
| `pdf-header-footer` | PDF Header & Footer | new-engine:pdf | pdf.general | implemented |
| `pdf-add-date` | Add Date to PDF | new-engine:pdf | pdf.datetime | implemented |
| `pdf-bates` | Bates Numbering | new-engine:pdf | pdf.general | implemented |
| `pdf-flatten` | Flatten PDF Form | new-engine:pdf | pdf.general | implemented |
| `pdf-structure` | PDF Structure Inspector | new-engine:pdf | pdf.general | implemented |
| `pdf-page-counter` | PDF Page Counter | new-engine:pdf | pdf.text | implemented |
| `pdf-page-dimensions` | PDF Page Size & Orientation | new-engine:pdf | pdf.inspect | implemented |
| `pdf-version` | PDF Version Checker | new-engine:pdf | pdf.general | implemented |
| `pdf-fonts` | PDF Font Inspector | new-engine:pdf | pdf.typography | implemented |
| `pdf-attachments` | PDF Attachment Extractor | new-engine:pdf | pdf.general | implemented |
| `pdf-color-space` | PDF Color Space Inspector | new-engine:pdf | pdf.color | implemented |
| `text-to-pdf` | Text to PDF | new-engine:pdf | pdf.general | implemented |
| `markdown-to-pdf` | Markdown to PDF | new-engine:pdf | pdf.markdown | implemented |
| `docx-to-pdf` | Word to PDF | new-engine:pdf | pdf.general | implemented |
| `pptx-to-pdf` | PowerPoint to PDF | new-engine:pdf | pdf.general | implemented |
| `xlsx-to-pdf` | Excel to PDF | new-engine:pdf | pdf.general | implemented |
| `html-to-pdf` | HTML to PDF | new-engine:pdf | pdf.html | implemented |
| `pdf-word-counter` | PDF Word Counter | new-engine:pdf | pdf.text | implemented |
| `pdf-to-html` | PDF to HTML | new-engine:pdf | pdf.html | implemented |
| `pdf-presentation` | PDF Presentation Mode | new-engine:pdf | pdf.general | implemented |
| `pdf-to-webp` | PDF to WebP | new-engine:pdf | pdf.general | implemented |
| `pdf-to-jpg` | PDF to JPG | existing | pdf.general | implemented |
| `pdf-to-png` | PDF to PNG | existing | pdf.general | implemented |
| `pdf-extract-odd-even` | Extract Odd or Even Pages | new-engine:pdf | pdf.extract | implemented |
| `pdf-unlock` | Unlock PDF | new-engine:pdf | pdf.general | implemented |
| `pdf-protect` | Protect PDF | new-engine:pdf | pdf.general | implemented |
| `pdf-change-password` | Change PDF Password | new-engine:pdf | pdf.password | implemented |
| `pdf-restrict` | Restrict PDF Permissions | new-engine:pdf | pdf.general | implemented |
| `pdf-n-up` | N-up PDF (Pages per Sheet) | new-engine:pdf | pdf.general | implemented |
| `pdf-booklet` | PDF Booklet Maker | new-engine:pdf | pdf.general | implemented |
| `pdf-crop` | Crop PDF | new-engine:pdf | pdf.transform | implemented |
| `pdf-resize` | Resize PDF Pages | new-engine:pdf | pdf.transform | implemented |
| `pdf-margins` | Add Margins to PDF | new-engine:pdf | pdf.general | implemented |
| `pdf-interleave` | Merge Front & Back Scans | new-engine:pdf | pdf.general | implemented |
## Data tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `csv-studio` | CSV Studio | mini-app | data.csv | mini-app |
| `json-studio` | JSON Studio | mini-app | data.json | mini-app |
| `csv-analyzer` | CSV Analyzer | new-engine:data | data.csv | implemented |
| `csv-cleaner` | CSV Cleaner | existing | data.csv | implemented |
| `csv-chart` | CSV Charts | new-engine:data | data.csv | implemented |
| `csv-duplicates` | Duplicate Row Finder | new-engine:data | data.csv | implemented |
| `csv-missing` | Missing Value Analyzer | new-engine:data | data.csv | implemented |
| `csv-split-column` | Column Splitter | new-engine:data | data.organize | implemented |
| `csv-merge-columns` | Column Merger | new-engine:data | data.organize | implemented |
| `csv-sort-filter` | Sort & Filter Data | new-engine:data | data.effects | implemented |
| `csv-to-json` | CSV to JSON | new-engine:data | data.json | implemented |
| `json-to-csv` | JSON to CSV | new-engine:data | data.json | implemented |
| `json-formatter` | JSON Formatter | existing | dev.json | implemented |
| `json-validator` | JSON Validator | new-engine:developer | developer.json | implemented |
| `json-viewer` | JSON Viewer | new-engine:developer | developer.json | implemented |
| `json-schema` | JSON Schema Generator | new-engine:developer | developer.json | implemented |
| `json-diff` | JSON Diff | new-engine:developer | developer.json | implemented |
| `tsv-to-csv` | TSV to CSV | new-engine:data | data.csv | implemented |
| `csv-to-tsv` | CSV to TSV | new-engine:data | data.csv | implemented |
| `csv-delimiter-converter` | CSV Delimiter Converter | new-engine:data | data.csv | implemented |
| `csv-validator` | CSV Validator | new-engine:data | data.csv | implemented |
| `csv-formatter` | CSV Formatter | new-engine:data | data.csv | implemented |
| `statistics-calculator` | Statistics Calculator | new-engine:calculator | calculator.calculator | implemented |
| `standard-deviation` | Standard Deviation Calculator | new-engine:calculator | calculator.general | implemented |
| `percentile-calculator` | Percentile Calculator | new-engine:calculator | calculator.calculator | implemented |
## Developer tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `regex-tester` | Regex Tester | new-engine:developer | developer.regex | implemented |
| `regex-library` | Regex Patterns | new-engine:developer | developer.regex | implemented |
| `diff-checker` | Diff Checker | new-engine:developer | developer.validate | implemented |
| `jwt-decoder` | JWT Decoder | new-engine:developer | developer.encode | implemented |
| `base64` | Base64 Encoder | new-engine:developer | developer.encode | implemented |
| `base64-decode` | Base64 Decoder | existing | dev.encode | implemented |
| `url-encoder` | URL Encoder | new-engine:developer | developer.encode | implemented |
| `url-decoder` | URL Decoder | new-engine:developer | developer.encode | implemented |
| `html-entities` | HTML Encoder | new-engine:developer | developer.html | implemented |
| `html-decode` | HTML Decoder | new-engine:developer | developer.html | implemented |
| `hash-generator` | Hash Generator | existing | file.hash | implemented |
| `uuid-generator` | UUID Generator | existing | dev.generate | implemented |
| `nanoid-generator` | Nano ID Generator | new-engine:developer | developer.generate | implemented |
| `timestamp-converter` | Timestamp Converter | new-engine:calculator | calculator.convert | implemented |
| `sql-formatter` | SQL Formatter | new-engine:developer | developer.format | implemented |
| `sql-minifier` | SQL Minifier | new-engine:developer | developer.format | implemented |
| `yaml-formatter` | YAML Formatter | new-engine:developer | developer.yaml | implemented |
| `yaml-json` | YAML ⇄ JSON | new-engine:developer | developer.json | implemented |
| `xml-formatter` | XML Formatter | new-engine:developer | developer.xml | implemented |
| `xml-validator` | XML Validator | new-engine:developer | developer.xml | implemented |
| `cron-helper` | Cron Expression Helper | new-engine:developer | developer.devops | implemented |
| `http-status` | HTTP Status Codes | new-engine:developer | developer.general | implemented |
| `mime-lookup` | MIME Type Lookup | new-engine:developer | developer.general | implemented |
| `user-agent` | User-Agent Inspector | new-engine:calculator | calculator.datetime | implemented |
| `browser-info` | Browser Info | excluded:browser info | —.general | excluded |
| `keyboard-tester` | Keyboard Inspector | excluded:hardware test | —.validate | excluded |
| `hex-encoder` | Hex Encoder | new-engine:developer | developer.encode | implemented |
| `hex-decoder` | Hex Decoder | new-engine:developer | developer.encode | implemented |
| `binary-converter` | Text ⇄ Binary | new-engine:text | text.convert | implemented |
| `ascii-converter` | Text ⇄ ASCII Codes | new-engine:developer | developer.effects | implemented |
| `octal-converter` | Text ⇄ Octal | new-engine:text | text.convert | implemented |
| `unicode-converter` | Unicode Escape Converter | new-engine:developer | developer.convert | implemented |
| `code-point-converter` | Text ⇄ Unicode Code Points | new-engine:developer | developer.convert | implemented |
| `base32-encoder` | Base32 Encode / Decode | new-engine:developer | developer.encode | implemented |
| `rot13` | ROT13 | new-engine:developer | developer.general | implemented |
| `morse-code` | Morse Code Translator | new-engine:developer | developer.general | implemented |
| `unicode-inspector` | Unicode Character Inspector | new-engine:developer | developer.general | implemented |
| `json-minifier` | JSON Minifier | existing | dev.json | implemented |
| `json-sort-keys` | JSON Sort Keys | new-engine:developer | developer.json | implemented |
| `json-flatten` | JSON Flatten | new-engine:developer | developer.json | implemented |
| `json-unflatten` | JSON Unflatten | new-engine:developer | developer.json | implemented |
| `json-escape` | JSON Escape | new-engine:developer | developer.json | implemented |
| `json-unescape` | JSON Unescape | new-engine:developer | developer.json | implemented |
| `json-path` | JSONPath Tester | new-engine:developer | developer.json | implemented |
| `json-to-typescript` | JSON to TypeScript | new-engine:developer | developer.json | implemented |
| `url-parser` | URL Parser | new-engine:developer | developer.parse | implemented |
| `url-cleaner` | URL Cleaner | existing | dev.text | implemented |
| `utm-cleaner` | UTM Cleaner | new-engine:developer | developer.text | implemented |
| `query-string-builder` | Query String Builder | mini-app | developer.general | implemented |
| `query-string-parser` | Query String Parser | new-engine:developer | developer.parse | implemented |
| `utm-builder` | UTM Link Builder | mini-app | developer.general | implemented |
| `http-client` | HTTP Client | new-engine:developer | developer.general | excluded |
| `curl-converter` | cURL Converter | new-engine:developer | developer.convert | implemented |
| `curl-generator` | cURL Generator | new-engine:developer | developer.generate | implemented |
| `fetch-generator` | fetch() Code Generator | new-engine:developer | developer.generate | implemented |
| `axios-generator` | Axios Code Generator | new-engine:developer | developer.generate | implemented |
| `httpie-generator` | HTTPie Command Generator | new-engine:developer | developer.generate | implemented |
| `http-headers-reference` | HTTP Headers Reference | new-engine:developer | developer.general | implemented |
| `git-commands` | Git Command Reference | new-engine:developer | developer.general | implemented |
| `ascii-table` | ASCII Table | new-engine:data | data.effects | implemented |
| `gitignore-generator` | Gitignore Generator | new-engine:developer | developer.generate | implemented |
| `conventional-commit` | Conventional Commit Builder | new-engine:developer | developer.general | implemented |
| `git-branch-name` | Git Branch Name Generator | new-engine:developer | developer.generate | implemented |
| `semver-calculator` | SemVer Calculator | new-engine:calculator | calculator.calculator | implemented |
| `semver-parser` | SemVer Parser | new-engine:developer | developer.parse | implemented |
| `github-url-parser` | GitHub URL Parser | new-engine:developer | developer.parse | implemented |
| `csv-to-sql` | CSV to SQL INSERT | new-engine:data | data.csv | implemented |
| `json-to-sql` | JSON to SQL INSERT | new-engine:developer | developer.json | implemented |
| `sql-insert-generator` | SQL INSERT Generator | new-engine:developer | developer.generate | implemented |
| `sql-in-clause` | SQL IN Clause Generator | new-engine:developer | developer.sql | implemented |
| `mock-data-generator` | Mock Data Generator | new-engine:data | data.generate | implemented |
| `mock-json` | Mock JSON Generator | new-engine:developer | developer.json | implemented |
| `mock-csv` | Mock CSV Generator | new-engine:data | data.csv | implemented |
| `html-formatter` | HTML Formatter | new-engine:developer | developer.format | implemented |
| `html-minifier` | HTML Minifier | new-engine:developer | developer.format | implemented |
| `css-formatter` | CSS Formatter | new-engine:developer | developer.format | implemented |
| `css-minifier` | CSS Minifier | new-engine:developer | developer.format | implemented |
| `html-playground` | HTML / CSS / JS Playground | mini-app | developer.html | excluded |
| `css-playground` | CSS Playground | mini-app | developer.css | excluded |
| `javascript-playground` | JavaScript Playground | mini-app | developer.network | excluded |
| `regex-escape` | Regex Escape | new-engine:developer | developer.regex | implemented |
| `regex-splitter` | Regex Splitter | new-engine:developer | developer.organize | implemented |
| `regex-match-extractor` | Regex Match Extractor | new-engine:developer | developer.extract | implemented |
| `jwt-generator` | JWT Generator / Signer | new-engine:developer | developer.jwt | secure-local-only |
| `subnet-calculator` | Subnet / CIDR Calculator | new-engine:developer | developer.calculator | implemented |
| `cidr-splitter` | Subnet Splitter | new-engine:developer | developer.organize | implemented |
| `ip-range-to-cidr` | IP Range to CIDR | new-engine:developer | developer.network | implemented |
| `ipv6-calculator` | IPv6 Calculator | new-engine:calculator | calculator.calculator | implemented |
| `ip-converter` | IP Address Converter | new-engine:calculator | calculator.convert | implemented |
| `chmod-calculator` | chmod Calculator | new-engine:developer | developer.calculator | implemented |
| `code-to-image` | Code to Image | new-engine:image | image.datetime | implemented |
## Text tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `markdown-editor` | Markdown Editor | mini-app | text.markdown | mini-app |
| `markdown-preview` | Markdown Preview | new-engine:developer | developer.markdown | implemented |
| `latex-editor` | LaTeX Editor | mini-app | text.latex | mini-app |
| `text-cleaner` | Text Cleaner | existing | text.text | implemented |
| `text-analyzer` | Text Analyzer | new-engine:text | text.general | implemented |
| `word-counter` | Word Counter | existing | text.text | implemented |
| `character-counter` | Character Counter | new-engine:text | text.text | implemented |
| `reading-time` | Reading Time | new-engine:calculator | calculator.datetime | implemented |
| `remove-duplicate-lines` | Remove Duplicate Lines | existing | text.general | implemented |
| `sort-lines` | Sort Lines | existing | text.text | implemented |
| `reverse-lines` | Reverse Lines | new-engine:text | text.general | implemented |
| `remove-empty-lines` | Remove Empty Lines | new-engine:text | text.general | implemented |
| `extract-urls` | Extract URLs | existing | text.extract | implemented |
| `extract-emails` | Extract Emails | existing | text.extract | implemented |
| `extract-hashtags` | Extract Hashtags | existing | text.extract | implemented |
| `extract-mentions` | Extract Mentions | new-engine:text | text.extract | implemented |
| `case-converter` | Case Converter | new-engine:text | text.text | implemented |
| `camel-case` | camelCase | existing | text.text | implemented |
| `pascal-case` | PascalCase | new-engine:text | text.text | implemented |
| `snake-case` | snake_case | existing | text.text | implemented |
| `kebab-case` | kebab-case | new-engine:text | text.text | implemented |
| `slug-generator` | Slug Generator | existing | text.generate | implemented |
| `lorem-ipsum` | Lorem Ipsum | new-engine:text | text.generate | implemented |
| `text-diff` | Text Diff | new-engine:developer | developer.diff | implemented |
| `find-replace` | Find & Replace | new-engine:text | text.general | implemented |
| `line-numbers` | Line Numbers | new-engine:text | text.general | implemented |
| `whitespace-visualizer` | Whitespace Visualizer | new-engine:text | text.general | implemented |
| `markdown-to-html` | Markdown to HTML | new-engine:developer | developer.html | implemented |
| `html-to-markdown` | HTML to Markdown | new-engine:developer | developer.html | implemented |
| `markdown-toc` | Markdown TOC Generator | new-engine:developer | developer.markdown | implemented |
| `markdown-link-extractor` | Markdown Link Extractor | new-engine:developer | developer.extract | implemented |
| `markdown-formatter` | Markdown Formatter | new-engine:developer | developer.format | implemented |
| `duplicate-word-finder` | Duplicate Word Finder | new-engine:text | text.general | implemented |
| `repeated-phrase-finder` | Repeated Phrase Finder | new-engine:text | text.general | implemented |
| `shuffle-lines` | Shuffle Lines | new-engine:text | text.general | implemented |
| `trim-whitespace` | Trim Whitespace | new-engine:text | text.edit | implemented |
| `remove-extra-spaces` | Remove Extra Spaces | new-engine:text | text.general | implemented |
| `strip-html-tags` | Strip HTML Tags | new-engine:developer | developer.html | implemented |
| `smart-quotes` | Smart Quotes to Straight | mini-app | text.document | implemented |
| `extract-numbers` | Extract Numbers | new-engine:text | text.extract | implemented |
| `extract-phone-numbers` | Extract Phone Numbers | new-engine:text | text.extract | implemented |
| `constant-case` | CONSTANT_CASE | new-engine:text | text.text | implemented |
| `dot-case` | dot.case | new-engine:text | text.text | implemented |
| `path-case` | path/case | new-engine:text | text.text | implemented |
| `lowercase` | lowercase | new-engine:text | text.text | implemented |
| `uppercase` | UPPERCASE | new-engine:text | text.text | implemented |
| `title-case` | Title Case | new-engine:text | text.text | implemented |
| `sentence-case` | Sentence case | new-engine:text | text.text | implemented |
| `sentence-counter` | Sentence Counter | new-engine:text | text.text | implemented |
| `paragraph-counter` | Paragraph Counter | new-engine:text | text.text | implemented |
| `line-counter` | Line Counter | new-engine:text | text.text | implemented |
| `markdown-diff` | Markdown Diff | new-engine:developer | developer.diff | implemented |
| `fancy-text-generator` | Fancy Text Generator | new-engine:text | text.generate | implemented |
| `bold-text-generator` | Bold Text Generator | new-engine:text | text.generate | implemented |
| `italic-text-generator` | Italic Text Generator | new-engine:text | text.generate | implemented |
| `cursive-text-generator` | Cursive Text Generator | new-engine:text | text.generate | implemented |
| `strikethrough-text` | Strikethrough Text | new-engine:text | text.general | implemented |
| `upside-down-text` | Upside Down Text | new-engine:text | text.general | implemented |
| `small-caps-text` | Small Caps Text | new-engine:text | text.general | implemented |
| `bubble-text` | Bubble Text | new-engine:text | text.general | implemented |
| `fancy-to-plain-text` | Fancy Text to Plain Text | new-engine:text | text.general | implemented |
## Design tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `color-tools` | Color Picker | new-engine:design | design.color | implemented |
| `palette-generator` | Palette Generator | mini-app | design.generate | mini-app |
| `gradient-generator` | Gradient Generator | mini-app | design.generate | implemented |
| `css-shadow` | Shadow Generator | new-engine:developer | developer.css | implemented |
| `border-radius` | Border Radius | new-engine:design | design.frame | implemented |
| `contrast-checker` | Contrast Checker | new-engine:design | design.color | implemented |
| `type-scale` | Type Scale | new-engine:design | design.general | implemented |
| `font-pairing` | Font Pairing | new-engine:text | text.typography | implemented |
| `font-inspector` | Font Preview | new-engine:text | text.typography | implemented |
| `svg-tools` | SVG Viewer | new-engine:developer | developer.svg | implemented |
| `svg-optimizer` | SVG Optimizer | new-engine:developer | developer.svg | implemented |
| `svg-to-png` | SVG to PNG | existing | image.svg | implemented |
| `svg-inspector` | SVG Inspector | new-engine:developer | developer.svg | implemented |
| `spacing-calculator` | Spacing Calculator | new-engine:calculator | calculator.calculator | implemented |
| `text-shadow-generator` | Text Shadow Generator | new-engine:text | text.generate | implemented |
| `glassmorphism-generator` | Glassmorphism Generator | new-engine:design | design.generate | implemented |
| `neumorphism-generator` | Neumorphism Generator | new-engine:design | design.generate | implemented |
| `neo-brutalism-generator` | Neo-Brutalism Generator | new-engine:design | design.generate | implemented |
| `css-button-generator` | CSS Button Generator | new-engine:developer | developer.generate | implemented |
| `css-blob-generator` | CSS Blob Generator | new-engine:developer | developer.generate | implemented |
| `css-noise-generator` | CSS Noise Generator | new-engine:developer | developer.generate | implemented |
| `clamp-generator` | CSS clamp() Generator | new-engine:developer | developer.generate | implemented |
| `responsive-font-calculator` | Responsive Font Calculator | new-engine:text | text.typography | implemented |
| `color-blindness-simulator` | Color Blindness Simulator | new-engine:design | design.color | implemented |
| `background-generator` | Background Generator | new-engine:design | design.background | implemented |
| `mesh-gradient-generator` | Mesh Gradient Generator | mini-app | design.generate | mini-app |
| `pattern-generator` | Pattern Generator | new-engine:design | design.generate | implemented |
| `noise-texture-generator` | Noise Texture Generator | new-engine:text | text.generate | implemented |
| `css-pattern-generator` | CSS Pattern Generator | new-engine:developer | developer.generate | implemented |
| `px-to-rem` | px ⇄ rem / em Converter | new-engine:calculator | calculator.general | implemented |
| `viewport-calculator` | Viewport Unit Calculator | new-engine:calculator | calculator.calculator | implemented |
| `grid-calculator` | 8px Grid Calculator | new-engine:calculator | calculator.calculator | implemented |
| `golden-ratio` | Golden Ratio Calculator | new-engine:calculator | calculator.general | implemented |
## File tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `batch-images` | Batch Image Processor | new-engine:image | image.datetime | implemented |
| `file-inspector` | File Inspector | new-engine:file | file.general | implemented |
| `zip-tool` | ZIP Extractor | new-engine:file | file.archive | implemented |
| `zip-create` | ZIP Creator | new-engine:file | file.archive | implemented |
| `file-type-detector` | File Type Detector | new-engine:file | file.general | implemented |
| `file-size-analyzer` | File Size Analyzer | new-engine:file | file.general | implemented |
| `batch-rename` | Batch Rename | new-engine:file | file.rename | implemented |
| `duplicate-files` | Duplicate File Finder | new-engine:file | file.general | implemented |
| `file-compare` | File Compare | new-engine:file | file.inspect | implemented |
| `folder-inspector` | Folder Overview | new-engine:file | file.general | implemented |
| `zip-browser` | Archive Browser | new-engine:file | file.archive | implemented |
| `hex-viewer` | Hex Viewer | new-engine:file | file.viewer | implemented |
## Utilities

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `unix-timestamp` | Unix Timestamp | new-engine:calculator | calculator.datetime | implemented |
| `aspect-ratio` | Aspect Ratio Calculator | new-engine:calculator | calculator.general | implemented |
| `scientific-calculator-pro` | Scientific Calculator Pro | new-engine:calculator | calculator.calculator | implemented |
| `unit-converter` | Unit Converter | new-engine:calculator | calculator.convert | implemented |
| `length-converter` | Length Converter | new-engine:calculator | calculator.convert | implemented |
| `weight-converter` | Weight Converter | new-engine:calculator | calculator.convert | implemented |
| `temperature-converter` | Temperature Converter | new-engine:calculator | calculator.convert | implemented |
| `speed-converter` | Speed Converter | new-engine:calculator | calculator.edit | implemented |
| `area-converter` | Area Converter | new-engine:calculator | calculator.convert | implemented |
| `volume-converter` | Volume Converter | new-engine:calculator | calculator.edit | implemented |
| `bytes-converter` | Bytes Converter | new-engine:calculator | calculator.convert | implemented |
| `percentage-calculator` | Percentage Calculator | new-engine:calculator | calculator.calculator | implemented |
| `percentage-change` | Percentage Change | new-engine:calculator | calculator.datetime | implemented |
| `ratio-calculator` | Ratio Calculator | new-engine:calculator | calculator.calculator | implemented |
| `compound-interest` | Compound Interest | new-engine:calculator | calculator.general | implemented |
| `cagr-calculator` | CAGR Calculator | new-engine:calculator | calculator.calculator | implemented |
| `loan-calculator` | Loan Calculator | new-engine:calculator | calculator.calculator | implemented |
| `emi-calculator` | EMI Calculator | new-engine:calculator | calculator.calculator | implemented |
| `discount-calculator` | Discount Calculator | new-engine:calculator | calculator.text | implemented |
| `tip-calculator` | Tip Calculator | new-engine:calculator | calculator.calculator | implemented |
| `time-calculator` | Time Calculator | new-engine:calculator | calculator.calculator | implemented |
| `date-difference` | Date Difference | new-engine:developer | developer.diff | implemented |
| `timezone-converter` | Time Zone Converter | new-engine:calculator | calculator.convert | implemented |
| `dpi-calculator` | DPI & Print Size | new-engine:calculator | calculator.calculator | implemented |
| `resolution-calculator` | Resolution Calculator | new-engine:calculator | calculator.calculator | implemented |
| `scientific-calculator` | Scientific Calculator | new-engine:calculator | calculator.calculator | implemented |
| `simple-interest` | Simple Interest | new-engine:calculator | calculator.general | implemented |
| `sip-calculator` | SIP Calculator | new-engine:calculator | calculator.calculator | implemented |
| `inflation-calculator` | Inflation Calculator | new-engine:calculator | calculator.calculator | implemented |
| `savings-goal` | Savings Goal Calculator | new-engine:calculator | calculator.validate | implemented |
| `rule-of-72` | Rule of 72 | new-engine:utilities | utilities.general | implemented |
| `unit-price` | Unit Price Comparison | new-engine:business | business.convert | implemented |
| `vat-calculator` | VAT / GST / Sales Tax | new-engine:business | business.calculator | implemented |
| `average-calculator` | Average Calculator | new-engine:calculator | calculator.calculator | implemented |
| `weighted-average` | Weighted Average | new-engine:calculator | calculator.datetime | implemented |
| `prime-checker` | Prime Number Checker | new-engine:utilities | utilities.validate | implemented |
| `gcd-lcm` | GCD & LCM Calculator | new-engine:calculator | calculator.general | implemented |
| `factorial-calculator` | Factorial Calculator | new-engine:calculator | calculator.calculator | implemented |
| `exponent-calculator` | Exponent & Root Calculator | new-engine:calculator | calculator.calculator | implemented |
| `logarithm-calculator` | Logarithm Calculator | new-engine:calculator | calculator.calculator | implemented |
| `modulo-calculator` | Modulo Calculator | new-engine:calculator | calculator.calculator | implemented |
| `quadratic-solver` | Quadratic Equation Solver | new-engine:utilities | utilities.general | implemented |
| `fraction-calculator` | Fraction Calculator | new-engine:calculator | calculator.calculator | implemented |
| `split-bill` | Split Bill Calculator | new-engine:calculator | calculator.organize | implemented |
| `proportion-calculator` | Proportion Calculator | new-engine:calculator | calculator.calculator | implemented |
| `mortgage-calculator` | Mortgage Calculator | new-engine:calculator | calculator.calculator | implemented |
| `world-clock` | World Clock | new-engine:utilities | utilities.general | implemented |
| `qr-generator` | QR Code Generator | existing | qr.qr | implemented |
| `wifi-qr` | Wi-Fi QR Code | new-engine:developer | developer.qr | implemented |
| `vcard-qr` | Contact QR Code (vCard) | new-engine:developer | developer.qr | implemented |
| `qr-scanner` | QR Code Scanner | existing | qr.qr | implemented |
| `barcode-generator` | Barcode Generator | new-engine:developer | developer.qr | implemented |
| `ean-barcode` | EAN-13 Barcode | new-engine:developer | developer.qr | implemented |
| `upc-barcode` | UPC-A Barcode | new-engine:developer | developer.qr | implemented |
| `week-number` | Week Number | new-engine:utilities | utilities.general | implemented |
| `iso-8601-formatter` | ISO 8601 Formatter | new-engine:utilities | utilities.format | implemented |
| `relative-time` | Relative Time | new-engine:calculator | calculator.datetime | implemented |
| `countdown-timer` | Countdown | excluded:timer | —.text | excluded |
| `duration-calculator` | Duration Calculator | new-engine:calculator | calculator.calculator | implemented |
| `working-days` | Working Days Calculator | new-engine:calculator | calculator.general | implemented |
| `add-days` | Add / Subtract Days | new-engine:utilities | utilities.general | implemented |
| `random-number` | Random Number Generator | new-engine:utilities | utilities.random | implemented |
| `random-color` | Random Color Generator | new-engine:design | design.color | implemented |
| `random-name` | Random Name Generator | new-engine:utilities | utilities.random | implemented |
| `random-picker` | Random Picker | new-engine:utilities | utilities.random | implemented |
| `dice-roller` | Dice Roller & Coin Flip | new-engine:utilities | utilities.random | implemented |
| `number-base-converter` | Number Base Converter | new-engine:calculator | calculator.convert | implemented |
| `roman-numerals` | Roman Numeral Converter | new-engine:calculator | calculator.general | implemented |
| `number-to-words` | Number to Words | new-engine:text | text.general | implemented |
| `amount-in-words` | Amount in Words (Cheque Writer) | new-engine:text | text.general | implemented |
| `stopwatch` | Stopwatch | excluded:timer | —.general | excluded |
| `timer` | Countdown Timer | excluded:timer | —.datetime | excluded |
| `pomodoro-timer` | Pomodoro Timer | excluded:timer | —.datetime | excluded |
| `bmi-calculator` | BMI Calculator | new-engine:calculator | calculator.calculator | implemented |
| `calorie-calculator` | Calorie Calculator (TDEE) | new-engine:calculator | calculator.calculator | implemented |
| `age-calculator` | Age Calculator | new-engine:calculator | calculator.calculator | implemented |
| `fuel-cost-calculator` | Fuel Cost Calculator | new-engine:calculator | calculator.calculator | implemented |
| `electricity-cost-calculator` | Electricity Cost Calculator | new-engine:calculator | calculator.calculator | implemented |
| `pace-calculator` | Running Pace Calculator | new-engine:calculator | calculator.calculator | implemented |
## Business tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `invoice-generator` | Invoice Generator | mini-app | business.generate | implemented |
| `receipt-generator` | Receipt Generator | mini-app | business.generate | implemented |
| `quote-generator` | Quote / Estimate Generator | mini-app | business.generate | implemented |
| `bill-generator` | Simple Bill Generator | new-engine:business | business.generate | implemented |
| `expense-report` | Expense Report | new-engine:business | business.general | implemented |
| `packing-slip` | Packing Slip | new-engine:business | business.network | implemented |
| `profit-margin` | Profit Margin Calculator | new-engine:business | business.finance | implemented |
| `markup-calculator` | Markup Calculator | new-engine:calculator | calculator.calculator | implemented |
| `break-even-calculator` | Break-even Calculator | new-engine:calculator | calculator.calculator | implemented |
| `revenue-calculator` | Revenue Calculator | new-engine:calculator | calculator.calculator | implemented |
| `commission-calculator` | Commission Calculator | new-engine:calculator | calculator.calculator | implemented |
| `salary-calculator` | Hourly ↔ Annual Salary | new-engine:developer | developer.calculator | implemented |
| `roi-calculator` | ROI Calculator | new-engine:calculator | calculator.calculator | implemented |
| `roas-calculator` | ROAS Calculator | new-engine:calculator | calculator.calculator | implemented |
| `conversion-rate` | Conversion Rate Calculator | new-engine:calculator | calculator.general | implemented |
| `ctr-calculator` | CTR Calculator | new-engine:calculator | calculator.calculator | implemented |
| `cpm-calculator` | CPM Calculator | new-engine:calculator | calculator.calculator | implemented |
| `cpc-calculator` | CPC Calculator | new-engine:calculator | calculator.calculator | implemented |
| `invoice-hours` | Timesheet to Invoice | mini-app | business.document | implemented |
| `purchase-order` | Purchase Order Generator | new-engine:business | business.general | implemented |
| `proforma-invoice` | Proforma Invoice | mini-app | business.document | implemented |
| `credit-note` | Credit Note | new-engine:business | business.general | implemented |
| `freelance-rate-calculator` | Freelance Rate Calculator | new-engine:calculator | calculator.calculator | implemented |
## Social media tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `social-image-maker` | Social Image Maker | mini-app | social.datetime | mini-app |
| `social-image-resizer` | Social Image Resizer | mini-app | social.transform | implemented |
| `instagram-post-image` | Instagram Post (1080×1080) | new-engine:image | image.datetime | implemented |
| `instagram-story-image` | Instagram Story (1080×1920) | new-engine:image | image.datetime | implemented |
| `x-post-image` | X / Twitter Post Image (1600×900) | new-engine:image | image.datetime | implemented |
| `x-header-image` | X / Twitter Header (1500×500) | new-engine:image | image.datetime | implemented |
| `linkedin-post-image` | LinkedIn Post (1200×627) | new-engine:image | image.datetime | implemented |
| `linkedin-banner-image` | LinkedIn Banner (1584×396) | new-engine:image | image.datetime | implemented |
| `youtube-thumbnail-image` | YouTube Thumbnail (1280×720) | new-engine:image | image.thumbnail | implemented |
| `youtube-banner-image` | YouTube Banner (2560×1440) | new-engine:image | image.datetime | implemented |
| `og-image-maker` | Open Graph Image (1200×630) | mini-app | social.datetime | implemented |
| `profile-picture-maker` | Profile Picture Maker | mini-app | social.general | implemented |
| `social-character-counter` | Social Character Counter | new-engine:social | social.text | implemented |
| `caption-formatter` | Caption Formatter | new-engine:social | social.social | implemented |
| `line-break-formatter` | Line Break Formatter | new-engine:social | social.format | implemented |
| `hashtag-formatter` | Hashtag Formatter | new-engine:developer | developer.hash | implemented |
| `thread-splitter` | Thread Splitter | new-engine:social | social.organize | implemented |
## Privacy & security

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `password-generator` | Password Generator | existing | dev.password | implemented |
| `passphrase-generator` | Passphrase Generator | new-engine:privacy | privacy.generate | implemented |
| `random-string` | Random String Generator | new-engine:privacy | privacy.random | implemented |
| `secret-generator` | Secret Key Generator | new-engine:privacy | privacy.generate | secure-local |
| `exif-viewer` | EXIF Viewer | new-engine:privacy | privacy.viewer | implemented |
| `exif-remover` | EXIF Remover | new-engine:privacy | privacy.general | implemented |
| `text-redactor` | Text Redactor | new-engine:text | text.redact | implemented |
| `jwt-inspect` | Token Inspector | new-engine:developer | developer.jwt | secure-local |
| `random-hex` | Random Hex Generator | new-engine:privacy | privacy.random | implemented |
| `random-base64` | Random Base64 / Key Generator | new-engine:developer | developer.encode | implemented |
| `pin-generator` | PIN Generator | new-engine:privacy | privacy.generate | implemented |
| `file-hash` | File Hash / Checksum | existing | file.hash | implemented |
| `encrypt-file` | Encrypt File | new-engine:file | file.protect | secure-local-only |
| `decrypt-file` | Decrypt File | new-engine:file | file.protect | secure-local-only |
| `encrypt-text` | Encrypt Text | new-engine:text | text.protect | secure-local-only |
| `decrypt-text` | Decrypt Text | new-engine:text | text.protect | secure-local-only |
| `totp-generator` | 2FA Code Generator (TOTP) | new-engine:developer | developer.generate | secure-local-only |
| `key-pair-generator` | Key Pair Generator | new-engine:privacy | privacy.generate | secure-local-only |
| `ssh-key-generator` | SSH Key Generator | new-engine:privacy | privacy.generate | secure-local-only |
| `rsa-key-generator` | RSA Key Generator | new-engine:privacy | privacy.generate | secure-local-only |
## Media tools

| Tool ID | Title | Classification | Engine family | v1 status |
|---|---|---|---|---|
| `audio-inspector` | Audio Inspector | new-engine:audio | audio.general | implemented |
| `audio-waveform` | Waveform Viewer | new-engine:audio | audio.general | implemented |
| `audio-trimmer` | Audio Trimmer | new-engine:audio | audio.edit | implemented |
| `video-inspector` | Video Metadata | new-engine:video | video.general | implemented |
| `video-frames` | Video Frame Extractor | new-engine:video | video.frame | implemented |
| `video-thumbnails` | Video Thumbnails | new-engine:video | video.thumbnail | implemented |
| `video-to-gif` | Video to GIF | existing | video.gif | implemented |
| `gif-frames` | GIF Frame Extractor | new-engine:video | video.frame | implemented |
| `audio-spectrogram` | Audio Spectrogram | new-engine:audio | audio.general | implemented |
| `extract-audio` | Extract Audio from Video | existing | video.extract | implemented |
| `audio-volume` | Change Audio Volume | new-engine:audio | audio.edit | implemented |
| `audio-fade` | Audio Fade In / Out | new-engine:audio | audio.general | implemented |
| `video-trim` | Trim Video | new-engine:video | video.edit | implemented |
| `video-crop` | Crop Video | new-engine:video | video.transform | implemented |
| `video-compress` | Compress Video | new-engine:video | video.optimize | implemented |
| `video-resize` | Resize Video | new-engine:video | video.transform | implemented |
| `mute-video` | Remove Audio from Video | new-engine:video | video.general | implemented |
| `gif-maker-media` | Images to GIF | mini-app | media.gif | implemented |
| `screen-recorder` | Screen Recorder | excluded:device capture, not chat | —.general | excluded |
| `webcam-recorder` | Webcam Recorder | excluded:device capture, not chat | —.general | excluded |
| `voice-recorder` | Voice Recorder | new-engine:audio | audio.general | implemented |
| `webcam-photo` | Webcam Photo | excluded:device capture, not chat | —.general | excluded |
| `audio-speed` | Change Audio Speed | new-engine:audio | audio.edit | implemented |
| `audio-tempo` | Change Tempo (Keep Pitch) | new-engine:audio | audio.general | implemented |
| `audio-pitch` | Pitch Shifter | new-engine:audio | audio.edit | implemented |
| `reverse-audio` | Reverse Audio | new-engine:audio | audio.general | implemented |
| `normalize-audio` | Normalize Audio | existing | audio.edit | implemented |
| `remove-silence` | Remove Silence | new-engine:media | media.general | implemented |
| `stereo-to-mono` | Stereo ↔ Mono | new-engine:media | media.general | implemented |
| `audio-converter` | Audio to WAV Converter | existing | audio.convert | implemented |
| `audio-joiner` | Audio Joiner | new-engine:audio | audio.general | implemented |
| `tone-generator` | Tone Generator | new-engine:media | media.generate | implemented |
| `noise-generator` | White / Pink / Brown Noise | new-engine:media | media.generate | implemented |
| `frequency-sweep` | Frequency Sweep | new-engine:media | media.general | implemented |
| `binaural-beats` | Binaural Beats | new-engine:media | media.general | implemented |
| `dtmf-generator` | DTMF Tone Generator | new-engine:media | media.generate | implemented |
| `metronome` | Metronome | excluded:timer | —.general | implemented |
| `video-rotate` | Rotate / Flip Video | new-engine:video | video.transform | implemented |
| `video-speed` | Change Video Speed | new-engine:video | video.edit | implemented |
| `video-converter` | Video Converter (WebM / MP4) | existing | video.convert | implemented |
