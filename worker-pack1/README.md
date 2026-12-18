# Anjamino Worker Pack 1

Local, offline file-processing engines for the Anjamino Telegram toolbox.

This pack contains **only the worker layer**. It does not contain a Telegram bot, Telegram token, API key, network call, or external service integration. The worker receives local input paths, writes new files inside `--out-dir`, and returns a JSON result.

- Runtime target: **Python 3.12 on Linux**
- System tools used: **none** (no ffmpeg, ffprobe, or LibreOffice call is needed by these tools)
- Libraries: Pillow, PyMuPDF, pypdf + cryptography, qrcode, OpenCV (headless), NumPy, arabic-reshaper, python-bidi
- Test runner: pytest
- Version: 1.0.0

---

## 1. Install

From the `anjamino-worker-pack1` directory on Linux:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install -e . --no-deps --no-build-isolation
```

`requirements.txt` pins every direct and transitive dependency to an exact version. The editable install is local only; `--no-build-isolation` works because `setuptools` is pinned in `requirements.txt`.

After this, both commands below work:

```bash
python -m anjamino_worker --help
anjamino-worker --help
```

If you do not want an editable install, run the CLI with `PYTHONPATH=src python -m anjamino_worker ...` instead.

---

## 2. Run

```bash
python -m anjamino_worker run --job job.json --out-dir ./out
```

The worker:

1. Reads `job.json` as UTF-8.
2. Writes output files only inside `--out-dir`.
3. Writes `./out/result.json`.
4. Prints exactly the same JSON to stdout.
5. Exits with code `0` only when `"ok": true`; any error exits with code `1`.

`result.json` is written atomically through a temporary file and rename. Output files are first written to a temporary path in `--out-dir` and then atomically renamed to collision-free final names. Input files are never modified.

### Job format

```json
{
  "job_id": 123,
  "tool_id": "image.compress",
  "input_paths": ["/absolute/path/input.jpg"],
  "params": {"quality": 80, "format": "jpeg"},
  "limits": {
    "max_input_bytes": 2147483648,
    "max_pixels": 100000000,
    "max_pdf_pages": 1000,
    "timeout_seconds": 900
  }
}
```

- `job_id`: non-negative integer.
- `tool_id`: one of the 26 exact IDs in section 4.
- `input_paths`: list of local regular files. Use absolute paths. Each file must exist and be no larger than `max_input_bytes`.
- `params`: object; omitted keys use defaults. Unknown keys are ignored.
- `limits`: optional object; omitted keys use the defaults below. `timeout_seconds` may be an integer or float.

### Limits

| Limit | Default | Applies to |
|---|---:|---|
| `max_input_bytes` | `2147483648` (2 GiB) | Each input file, checked before tool work. |
| `max_pixels` | `100000000` | Decoded input images, compressed PDF images, and each rendered PDF page. |
| `max_pdf_pages` | `1000` | Input PDF pages and total pages of merged output. |
| `timeout_seconds` | `900` | Wall-clock job deadline. |
| `max_extracted_bytes` | `1073741824` (1 GiB) | Optional archive limit: total extracted ZIP bytes. |
| `max_archive_files` | `10000` | Optional archive limit: total ZIP entries, including directories. |

`max_extracted_bytes` and `max_archive_files` may be added to `limits`; the four limits in the job contract remain valid without them.

### Success result

```json
{
  "ok": true,
  "job_id": 123,
  "tool_id": "image.compress",
  "outputs": [
    {
      "path": "output.jpg",
      "name": "output.jpg",
      "mime_type": "image/jpeg",
      "size_bytes": 12345,
      "kind": "image"
    }
  ],
  "report": {
    "input_bytes": 50000,
    "output_bytes": 12345,
    "saved_percent": 75.31,
    "details": {}
  },
  "message_fa": "انجام شد ✅"
}
```

- `outputs[].path` is relative to `--out-dir` and uses `/` separators. It is a file name for flat outputs, or `folder/file` for extracted ZIP trees.
- `size_bytes`, `report.input_bytes`, and `report.output_bytes` are measured from files on disk.
- `saved_percent = round((input_bytes - output_bytes) / input_bytes * 100, 2)`. It is negative when output is larger and `0.0` when input bytes are zero.
- `report.details` contains the tool-specific report. Files such as images, PDFs, text files, and JSON reports are listed in `outputs`.

### Error result

```json
{
  "ok": false,
  "job_id": 123,
  "tool_id": "image.compress",
  "error_code": "INVALID_INPUT",
  "message_fa": "فایل ورودی معتبر نیست.",
  "details": {}
}
```

No Python traceback is ever written to `result.json` or stdout. Unexpected exceptions become `PROCESSING_FAILED` with only the exception type in `details.error_type`.

### Stable error codes

| Code | Meaning |
|---|---|
| `INVALID_INPUT` | Missing/unreadable input, invalid job or parameter, corrupt data, wrong page range, unsafe ZIP name, no QR found. |
| `UNSUPPORTED_FORMAT` | Real format or requested format/tool is not supported; for example non-image data, non-PDF data, encrypted ZIP extraction, or QR scanning when OpenCV is unavailable. |
| `LIMIT_EXCEEDED` | Input size, pixels, PDF pages, archive extraction, archive entries, memory, timeout, or job-file size limit exceeded. |
| `PASSWORD_REQUIRED` | A PDF needs a password, or an encrypted PDF is passed to a tool that has no password parameter. |
| `WRONG_PASSWORD` | `pdf.decrypt` received an incorrect password. |
| `NO_IMPROVEMENT` | Compression would not make the file smaller, resize would not change dimensions, transform has no operation, PDF is not encrypted, or metadata strip found nothing removable. No output file is published. |
| `PROCESSING_FAILED` | A defensive catch-all for unexpected failures or failed writes. |

Persian messages are always present in `message_fa`. Details keys are English for gateway compatibility.

---

## 3. Quick start with a real job

Create `job.json` with an existing absolute input path:

```json
{
  "job_id": 1,
  "tool_id": "image.compress",
  "input_paths": ["/home/user/photo.jpg"],
  "params": {"quality": 75, "format": "jpeg", "max_width": 1920},
  "limits": {"max_input_bytes": 2147483648, "max_pixels": 100000000, "max_pdf_pages": 1000, "timeout_seconds": 900}
}
```

Run:

```bash
python -m anjamino_worker run --job job.json --out-dir ./out
echo "exit code: $?"
cat ./out/result.json
```

The files in `examples/` are illustrative and contain placeholder input paths:

- `examples/job-image-compress.json`
- `examples/job-pdf-split.json`
- `examples/result-success.json`
- `examples/result-error.json`

---

## 4. Full tool and parameter table

Common conventions:

- Integer parameters reject booleans and floats. Numeric parameters accept integers/floats but reject booleans, NaN, and infinity.
- `page` selections are **1-based** and inclusive. `"1-3,5,8-10"` means pages 1, 2, 3, 5, 8, 9, 10. Persian/Arabic digits and `،` are accepted. Duplicate, reversed, zero, out-of-range, and malformed selections are rejected.
- PNG `quality` is not lossy quality. It controls zlib `compress_level` as `round((100 - quality) * 9 / 99)`, so quality 1 is strongest compression and quality 100 is uncompressed. GIF/BMP/TIFF ignore `quality`.
- Output names use the input stem. Collisions with existing files or earlier outputs receive `-1`, `-2`, etc. before the extension. Persian and Unicode filenames are preserved; path separators, control characters, bidi overrides, and Windows-unsafe characters are removed or replaced.

### Image tools (Pillow)

| Tool ID | Inputs | Parameters (default / allowed values) | Output |
|---|---|---|---|
| `image.inspect` | 1 image | None | `{stem}-info.json` with width, height, format, mode, size, EXIF presence, orientation, ICC presence, frame count, and animation flag. |
| `image.compress` | 1 image | `quality` int `1-100` (80); `format` `jpeg\|webp\|png\|keep` (`keep`); `max_width`, `max_height` optional int `1-100000`; `target_bytes` optional int `>=1` | `{stem}-compressed.{jpg\|webp\|png}`. Fits inside max dimensions without upscaling. `target_bytes` runs a binary search on quality and reports `target_met`; if the target cannot be met, the smallest candidate is returned when it is still smaller than the input. If the chosen output is not smaller than input, returns `NO_IMPROVEMENT` and publishes nothing. `keep` supports JPEG, PNG, WebP only. |
| `image.convert` | 1 image | `format` required `jpeg\|png\|webp\|bmp\|tiff\|gif`; `quality` int `1-100` (90) | `{stem}-converted.{ext}`. Transparency is flattened onto white for JPEG; GIF keeps binary transparency when possible. |
| `image.resize` | 1 image | `width` int `>=1`; `height` int `>=1`; `percent` number `0.01-10000`; `keep_aspect` bool (`true`); `allow_upscale` bool (`false`) | `{stem}-{W}x{H}.{jpg\|png\|webp}`. Use `percent` alone, or `width` and/or `height`. With `keep_aspect=true`, both bounds act as a fit box. With `keep_aspect=false`, both `width` and `height` are required. Same dimensions → `NO_IMPROVEMENT`. Non-JPEG/PNG/WebP inputs become PNG. |
| `image.transform` | 1 image | `rotate_degrees` number `-3600..3600` (0, counter-clockwise); `flip_horizontal` bool (`false`); `flip_vertical` bool (`false`); `grayscale` bool (`false`); `invert` bool (`false`) | `{stem}-transformed.{ext}`. Fixed order: EXIF transpose → rotate expand → horizontal flip → vertical flip → grayscale → invert. Rotation is normalized modulo 360. No operation → `NO_IMPROVEMENT`. Format kept for JPEG/PNG/WebP, otherwise PNG. |
| `image.strip_metadata` | 1 image | None | `{stem}-clean.{ext}`. Removes EXIF, XMP, IPTC, comments, and text chunks, and preserves ICC when Pillow supports writing it. If no removable metadata exists, the input is copied byte-for-byte. Otherwise pixels are re-encoded without metadata (JPEG quality 95). |
| `image.watermark_text` | 1 image | `text` required string `1-1000` chars; `position` `top-left\|top-center\|top-right\|center\|bottom-left\|bottom-center\|bottom-right` (`bottom-right`); `opacity` int `1-255` (180); `font_size_percent` number `1-100` (5, percent of shorter side); `color` Pillow color (`#ffffff`); `font_path` optional font file | `{stem}-watermarked.{ext}`. Text auto-shrinks and wraps to fit inside 80% of image height and margins. Format kept for JPEG/PNG/WebP, otherwise PNG. |

Notes:

- Image tools operate on the first frame of animated images. `image.inspect` reports the real frame count; all other image tools flatten to the first frame.
- EXIF orientation is applied before visual edits, so stripping metadata does not unexpectedly rotate the picture.
- `font_path` accepts an explicit local TTF/OTF/TTC file. Without it, the worker checks `ANJAMINO_FONT_PATH`, then known Vazirmatn/Noto Arabic/DejaVu Sans/Liberation/FreeSans/Arial/Tahoma paths, then scans common system font directories.

### PDF tools (PyMuPDF, pypdf)

| Tool ID | Inputs | Parameters (default / allowed values) | Output |
|---|---|---|---|
| `pdf.inspect` | 1 PDF | None | `{stem}-info.json` with page count, page sizes, per-page rotation/text info, metadata, encryption/password flags, and text presence. For password-protected files, page text/sizes cannot be read and text fields are `null`; the tool still reports encryption state. |
| `pdf.compress` | 1 PDF | `image_dpi` number `36-1200` (150); `jpeg_quality` int `1-100` (75); `grayscale` bool (`false`) | `{stem}-compressed.pdf`. Downscales embedded raster images to the effective displayed DPI, recompresses them as JPEG at the requested quality, optionally grayscale, and saves with garbage collection and stream/font deflation. Images with alpha/masks, animation, decoding errors, excessive pixels, or no size benefit are skipped. If final PDF is not smaller → `NO_IMPROVEMENT`. |
| `pdf.merge` | 2+ PDFs | None | `merged.pdf`. Inputs are appended in `input_paths` order. Total pages must stay within `max_pdf_pages`. Encrypted inputs → `PASSWORD_REQUIRED`. |
| `pdf.split` | 1 PDF | `pages` optional string (all pages); `mode` `single\|separate` (`separate`) | `single`: one `{stem}-pages.pdf` with selected pages in selection order. `separate`: `{stem}-page-NNNN.pdf` per selected page. |
| `pdf.extract_text` | 1 PDF | `pages` optional string (all pages) | `{stem}-text.txt` in UTF-8 with separators `--- Page N ---`. Empty pages still get a separator. |
| `pdf.to_images` | 1 PDF | `dpi` number `10-1200` (150, rounded to integer for rendering); `format` `png\|jpeg` (`png`); `pages` optional string (all pages) | One selected page: `{stem}-page-NNNN.{png\|jpg}`. Multiple selected pages: `{stem}-images.zip` containing `page-NNNN.{png\|jpg}`. JPEG render quality is fixed at 90. Each page must stay within `max_pixels`. |
| `pdf.rotate` | 1 PDF | `degrees` required int `90\|180\|270` (clockwise); `pages` optional string (all pages) | `{stem}-rotated.pdf`. Adds rotation to selected pages modulo 360. |
| `pdf.watermark_text` | 1 PDF | `text` required string `1-1000` chars; `opacity` number `0.01-1.0` (0.25); `font_size` number `6-500` (48, points); `rotation` number `-360..360` (45); `font_path` optional font file | `{stem}-watermarked.pdf`. Renders text to a transparent RGBA layer, rotates/fits it, and inserts it centered on every page. Not selectable text. |
| `pdf.encrypt` | 1 PDF | `user_password` required non-empty string `<=1024` chars; `owner_password` optional non-empty string `<=1024` chars (defaults to user password) | `{stem}-encrypted.pdf` using AES-256. Existing metadata is copied. Passwords are never written to the result. An already-encrypted input → `PASSWORD_REQUIRED`. |
| `pdf.decrypt` | 1 PDF | `password` optional string; required when the PDF asks for a password | `{stem}-decrypted.pdf` with encryption removed. Missing needed password → `PASSWORD_REQUIRED`; wrong password → `WRONG_PASSWORD`; unencrypted PDF → `NO_IMPROVEMENT`. |
| `pdf.remove_metadata` | 1 PDF | None | `{stem}-clean.pdf`. Clears standard document metadata and XMP XML metadata; content and page count stay unchanged. |

### File and archive tools

| Tool ID | Inputs | Parameters (default / allowed values) | Output |
|---|---|---|---|
| `file.inspect` | 1 file | None | `{stem}-info.json` with actual size, extension, MIME/type detected from magic bytes/content, and streaming SHA-256. Does not trust the extension. |
| `file.hash` | 1 file | `algorithms` non-empty list, subset of `md5`, `sha1`, `sha256`, `sha512` (all four); duplicates removed; case-insensitive | `{stem}-hashes.txt` plus the same hashes in `report.details.hashes`. One streaming pass in 1 MiB chunks. |
| `file.zip_create` | 1+ files | `compression_level` int `0-9` (6, deflate) | `{first-stem}-archive.zip` with inputs in order. Duplicate basenames get `-1`, `-2`, etc. inside the archive. ZIP64 enabled. |
| `file.zip_list` | 1 ZIP | None (`max_archive_files` also limits listed entries) | `{stem}-list.json` with each entry’s name, uncompressed/compressed bytes, directory flag, encryption flag, compression method, and totals. Does not extract. |
| `file.zip_extract` | 1 ZIP | None (archive limits from `limits`) | A new `{zip-stem}-extracted` directory (or `-1`, `-2`, ... collision suffix) inside `--out-dir`, with one output record per extracted file. Rejects absolute/drive paths, `..`, backslash traversal, empty/dot components, colons, symlinks, devices/FIFOs/sockets, duplicate/case-colliding names, file/directory prefix conflicts, encrypted entries (`UNSUPPORTED_FORMAT`), too many entries, and too many declared or streamed bytes. Extraction is staged in a temp directory and renamed atomically. |
| `file.rename` | 1 file | `new_name` required non-empty string `<=500` chars | Byte-copy of the input under the sanitized name inside `--out-dir`. Directory components are stripped, unsafe characters replaced with `_`, Windows reserved base names prefixed with `_`, trailing dots/spaces removed, and names limited to 200 UTF-8 bytes while keeping the suffix. Collisions get a numeric suffix. Input is never modified. |

### QR tools

| Tool ID | Inputs | Parameters (default / allowed values) | Output |
|---|---|---|---|
| `qr.generate` | 0 or 1 UTF-8 text file | `text` optional string override; if absent, one text file is required (max read 65,536 bytes, decoded as UTF-8 with optional BOM); `size` int `64-4096` (512); `error_correction` `L\|M\|Q\|H` (`M`); `foreground` color (`#000000`); `background` color (`#ffffff`); `format` `png\|svg` (`png`) | `anjamino-qr.png` or `anjamino-qr.svg`. QR uses UTF-8 byte mode, 4-module quiet zone, exact canvas size. `size` must be at least the module count including the quiet zone. Colors must differ. |
| `qr.scan` | 1 raster image | None | One decoded QR: `qr-content.txt` (exact UTF-8 payload). Multiple decoded QRs: `qr-content.json` with `{"count": N, "texts": [...]}`. No QR found → `INVALID_INPUT`. If OpenCV is unavailable → `UNSUPPORTED_FORMAT` with an honest Persian message. No fake success. |

QR scan uses OpenCV’s offline `QRCodeDetector` (single and multi-code detection) on the first frame converted to RGB. See limitations for cases where detection can fail.

---

## 5. Tests

Exact command from the project root, with the virtual environment active:

```bash
python -m pytest
```

Last local run:

```text
platform win32, Python 3.12.14, pytest 9.2.0
65 passed
```

The test suite generates every fixture programmatically (no binary fixture files) and covers all 26 tools plus:

- invalid inputs and missing files,
- parameter validation and pixel/byte/page limits,
- wrong and missing PDF passwords,
- `NO_IMPROVEMENT` for image and PDF compression,
- PNG transparency to JPEG white flattening,
- ZIP traversal, absolute paths, backslash traversal, symlink/device entries, duplicate/conflicting paths, zip-bomb byte limit, and entry-count limit,
- page-range parsing (valid, Persian digits, reversed, duplicate, zero, out-of-range, malformed),
- Persian input/output filenames and QR payloads,
- CLI exit codes, stdout/`result.json` equality, malformed job files, unknown tools, collision-free names, timeout handling, and rollback of outputs published before a late failure.

Test layout:

```text
tests/test_images.py        image tools
tests/test_pdf.py           PDF tools and page-range parser
tests/test_files.py         file, hash, ZIP, and rename tools
tests/test_qr.py            QR generation, scanning, and multi-code scan
tests/test_cli_contract.py  CLI/job/result contract and registry coverage
```

The suite was executed on Windows 11 with Python 3.12.14 in this delivery environment. The code and tests use portable Python/Pillow/PyMuPDF/OpenCV APIs and target Linux Python 3.12, but a separate Linux run was not available in this environment.

---

## 6. Safety and quality behavior

- Input existence, regular-file status, input byte limit, image pixel limit, PDF page limit, archive structure, and parameter ranges are checked before heavy work.
- No uploaded code, macro, HTML, or shell command is executed. The worker source uses no `subprocess` and no `shell=True`; only the CLI tests start a Python subprocess.
- Output paths are always inside `--out-dir`; staging paths are hidden temp files/directories in the same directory and are renamed atomically. If a job fails after publishing files, those collision-free published files are removed before the error result is returned.
- Allocation checks existing out-dir files and all input paths, so an output can never overwrite an input even when `--out-dir` is the input file’s directory.
- File hashing, copying, ZIP writing, ZIP extraction, and ZIP listing stream data in bounded chunks.
- PDF encryption uses pypdf AES-256 with `cryptography`; PDF parsing/rendering uses PyMuPDF; no JavaScript or embedded files are launched.
- Watermark text is drawn with Pillow, never interpreted as markup or code.
- Reports use measured on-disk sizes. No estimated size is reported as a real output size.
- All functions exposed as tool handlers have type hints and docstrings. The CLI catches expected and unexpected failures at the boundary.

---

## 7. Known limitations

These are real, intentional limits of this pack:

1. **Animated images:** all image tools except `image.inspect` process only the first frame. Animation is not preserved by compress, convert, resize, transform, metadata strip, or watermark. `image.inspect` reports frame count and animation status.
2. **PNG “quality”:** PNG is lossless. `quality` only maps to zlib compression effort; it does not reduce color depth or resolution. Use `image.convert` with `jpeg`/`webp` for lossy conversion.
3. **`image.compress` with `format="keep"`:** only JPEG, PNG, and WebP are accepted. GIF, BMP, TIFF, and others return `UNSUPPORTED_FORMAT`; choose an explicit output format instead.
4. **Metadata stripping:** when removable metadata exists, the image is re-encoded, so JPEG bytes are not identical to the input (visual content is preserved). ICC profiles are preserved when Pillow writes them; some exotic formats/profiles may not round-trip. A file with no removable metadata is copied byte-for-byte.
5. **Persian/Unicode watermark fonts:** no font file is bundled in the ZIP. The worker depends on a system Unicode font (or `font_path` / `ANJAMINO_FONT_PATH`). If none is found, Pillow’s built-in default font is used and non-Latin text may show missing glyphs; the result reports `font_limited: true`. Pillow’s Raqm text shaping is used when the installed Pillow supports it; otherwise the pack uses `arabic-reshaper` + `python-bidi` with a Unicode font. In the local Windows Pillow 13 wheel, Raqm was not available, so the fallback path was exercised.
6. **PDF watermark is raster:** the watermark is inserted as a transparent PNG overlay and is not selectable or searchable text. On pages with existing rotation or unusual crop boxes, center placement may need adjustment.
7. **PDF compression scope:** only embedded raster images without alpha/masks are reconsidered. Vector art, text, fonts’ glyph shapes, form fields, and masked/transparent images are not converted to JPEG. PDFs with no suitable images often return `NO_IMPROVEMENT` even after stream cleanup. JBIG2/JPX and unusual color spaces may be skipped if Pillow cannot decode them.
8. **Encrypted PDFs:** only `pdf.inspect` and `pdf.decrypt` can open a user-password-protected PDF. Other PDF tools return `PASSWORD_REQUIRED` because they have no password parameter. `pdf.inspect` cannot list page sizes/text for a locked file. For owner-password-only files that open without a user password, `pdf.decrypt` can remove restrictions without a password. PDF permission flags are not configurable through `pdf.encrypt`.
9. **`pdf.to_images` DPI:** the requested DPI is rounded to the nearest integer before rendering. JPEG page rendering uses fixed quality 90. Outputs are subject to `max_pixels` per page.
10. **QR generation:** payloads are limited by QR version 40 capacity and by the requested pixel size. `size` must be at least the QR module count plus the 4-module quiet zone; otherwise `INVALID_INPUT` explains that a larger size is required. SVG output is generated but `qr.scan` scans raster images only.
11. **QR scanning:** OpenCV may fail on very small, low-contrast, blurred, skewed, stylized, partially damaged, or overlapping QR codes. The tool decodes only the first frame, converts to RGB, and does not scan PDF/SVG directly. When OpenCV is missing it returns `UNSUPPORTED_FORMAT`, never a fake decode. Multiple detected codes are returned in one image when OpenCV’s multi-code detector finds them.
12. **ZIP extraction is deliberately narrow:** encrypted ZIPs are not extracted (no password parameter), symlinks/device entries/traversal/duplicates are rejected, and the entry limit counts directories as well as files. `file.zip_list` reads only the central directory, enforces the entry-count limit, and does not recursively inspect inner archives. No 7z/RAR extraction, no nested-archive bomb scanning beyond declared entry sizes and streamed totals.
13. **Magic-byte detection:** `file.inspect` recognizes common signatures and ZIP-based document layouts by member names. Exotic formats fall back to `application/octet-stream`; text detection is a UTF-8/UTF-16 heuristic, not libmagic.
14. **Timeout behavior:** on Unix main threads, `SIGALRM` interrupts long operations; all tools also check a monotonic deadline cooperatively at boundaries and inside loops. A single blocking C library call can finish after the deadline before the guard runs. On Windows, only cooperative checks are available (there is no `SIGALRM`). File locks or antivirus delays on Windows may extend the effective wall time.
15. **No office/video tools:** ffmpeg, ffprobe, and LibreOffice are not used because no tool in this pack needs them. Converting Office documents or media is outside this pack.
16. **Linux verification:** all tests passed on Windows with Python 3.12.14. A Linux machine was not available in the build environment to rerun the suite; the implementation avoids OS-specific commands and uses portable libraries.

---

## 8. Package layout

```text
anjamino-worker-pack1/
  README.md
  requirements.txt
  pyproject.toml
  src/anjamino_worker/
    __init__.py
    __main__.py
    cli.py
    contracts.py
    errors.py
    safety.py
    registry.py
    tools/
      __init__.py
      images.py
      pdf.py
      files.py
      qr.py
  tests/
    test_images.py
    test_pdf.py
    test_files.py
    test_qr.py
    test_cli_contract.py
  examples/
    job-image-compress.json
    job-pdf-split.json
    result-success.json
    result-error.json
```

`registry.py` is the single source of truth for the 26 tool IDs. `contracts.py` handles job parsing, limits, context, collision-free atomic publishing, and result construction. `safety.py` holds parameter validation, filename sanitization, archive path validation, streaming hashing, and the Unix timeout guard. Each `tools/*.py` module contains the handlers for its category.
