"""Wave 3 PDF engines: organize, stamp, layout, inspect, convert, secure."""

from __future__ import annotations

import datetime
import difflib
import html as html_lib
import io
import re
import secrets
import shutil
import subprocess
import zipfile
from pathlib import Path
from typing import Any

import pymupdf
from PIL import Image, ImageDraw

from ..contracts import JobContext, ToolOutcome
from ..errors import INVALID_INPUT, LIMIT_EXCEEDED, PROCESSING_FAILED, UNSUPPORTED_FORMAT, WRONG_PASSWORD, WorkerError
from ..safety import enum_param, int_param, number_param, str_param
from .images import render_text_layer
from .pdf import _PDF_MIME, _input_path, _open_unlocked_pdf, _save_tmp, _validate_page_count, parse_page_ranges

_FA = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
def fa(value: Any) -> str:
    return str(value).translate(_FA)

def gregorian_to_jalali(gy: int, gm: int, gd: int) -> tuple[int, int, int]:
    g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
    if gy > 1600:
        jy, gy = 979, gy - 1600
    else:
        jy, gy = 0, gy - 621
    gy2 = gy + 1 if gm > 2 else gy
    days = 365 * gy + (gy2 + 3) // 4 - (gy2 + 99) // 100 + (gy2 + 399) // 400 - 80 + gd + g_d_m[gm - 1]
    jy += 33 * (days // 12053); days %= 12053
    jy += 4 * (days // 1461); days %= 1461
    if days > 365:
        jy += (days - 1) // 365; days = (days - 1) % 365
    jm = 1 + min(days // 31, 6) if days < 186 else 7 + (days - 186) // 30
    jd = 1 + (days - (jm - 1) * 31 if jm <= 6 else days - 186 - (jm - 7) * 30)
    return jy, jm, jd

def jalali_today() -> str:
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3, minutes=30)))
    jy, jm, jd = gregorian_to_jalali(now.year, now.month, now.day)
    return f"{fa(jy)}/{fa(f'{jm:02d}')}/{fa(f'{jd:02d}')}"

def _publish(ctx: JobContext, tmp: Path, name: str) -> Any:
    try:
        return ctx.publish(tmp, name, _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp); raise

def _stamp(page: pymupdf.Page, text: str, position: str, size: float = 11.0) -> None:
    scale = 3.0
    layer, _ = render_text_layer(text, font_size=size * scale, color=(23, 50, 58), opacity=255,
                                 max_width=max(32, int(page.rect.width * 0.9 * scale)))
    buf = io.BytesIO(); layer.save(buf, format="PNG")
    w, h = layer.width / scale, layer.height / scale
    margin = 28.0
    x = {"left": page.rect.x0 + margin, "center": page.rect.x0 + (page.rect.width - w) / 2,
         "right": page.rect.x1 - margin - w}
    y = {"top": page.rect.y0 + margin / 2, "bottom": page.rect.y1 - margin / 2 - h}
    horiz, vert = position.rsplit("_", 1) if "_" in position else ("center", position)
    if horiz not in x: horiz = "center"
    if vert not in y: vert = "bottom"
    page.insert_image(pymupdf.Rect(x[horiz], y[vert], x[horiz] + w, y[vert] + h),
                      stream=buf.getvalue(), overlay=True, keep_proportion=True)

# ---------------------------------------------------------------- organize
def pdf_organize(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    mode = enum_param(params, "mode", ("delete", "duplicate", "reverse", "reorder", "odd", "even", "extract"), "extract")
    with _open_unlocked_pdf(ctx, 0) as doc:
        total = int(doc.page_count)
        if mode == "reverse":
            order = list(range(total, 0, -1))
        elif mode == "odd":
            order = list(range(1, total + 1, 2))
        elif mode == "even":
            order = list(range(2, total + 1, 2))
            if not order: raise WorkerError(INVALID_INPUT, "این PDF صفحه زوج ندارد.")
        else:
            raw = str_param(params, "pages", required=True, allow_empty=False, max_length=2000)
            assert raw is not None
            if mode == "reorder":
                # order may repeat pages; parse loosely
                norm = raw.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩،", "01234567890123456789,"))
                order = []
                for part in norm.split(","):
                    part = part.strip()
                    m = re.fullmatch(r"(\d+)(?:-(\d+))?", part)
                    if not m: raise WorkerError(INVALID_INPUT, "قالب ترتیب صفحه‌ها درست نیست؛ نمونه: ۳,۱,۲")
                    a, b = int(m.group(1)), int(m.group(2) or m.group(1))
                    step = 1 if b >= a else -1
                    order.extend(range(a, b + step, step))
                if not order or any(p < 1 or p > total for p in order):
                    raise WorkerError(INVALID_INPUT, "شماره صفحه در محدوده PDF نیست.")
            else:
                selected = parse_page_ranges(raw, total)
                if mode == "delete":
                    order = [p for p in range(1, total + 1) if p not in set(selected)]
                    if not order: raise WorkerError(INVALID_INPUT, "همه صفحه‌ها حذف می‌شوند؛ دست‌کم یک صفحه باید بماند.")
                elif mode == "duplicate":
                    order = []
                    for p in range(1, total + 1):
                        order.append(p)
                        if p in set(selected): order.append(p)
                else:
                    order = selected
        if len(order) > ctx.limits.max_pdf_pages:
            raise WorkerError(LIMIT_EXCEEDED, "تعداد صفحات خروجی از حد مجاز بیشتر است.")
        out = pymupdf.open()
        try:
            for p in order:
                ctx.check_deadline()
                out.insert_pdf(doc, from_page=p - 1, to_page=p - 1)
            tmp = _save_tmp(ctx, out)
        finally:
            out.close()
    output = _publish(ctx, tmp, f"{path.stem}-organized.pdf")
    return ToolOutcome(outputs=[output], details={"mode": mode, "pages_in": total, "pages_out": len(order), "order": order[:200]})

# ---------------------------------------------------------------- stamping
def pdf_page_numbers(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    position = enum_param(params, "position", ("bottom_center", "bottom_left", "bottom_right", "top_center"), "bottom_center")
    digits = enum_param(params, "digits", ("fa", "en"), "fa")
    start = int_param(params, "start", 1, minimum=0, maximum=100000)
    skip_first = bool(params.get("skip_first"))
    with _open_unlocked_pdf(ctx, 0) as doc:
        for i, page in enumerate(doc):
            ctx.check_deadline()
            if skip_first and i == 0: continue
            n = start + i
            _stamp(page, fa(n) if digits == "fa" else str(n), position)
        total = int(doc.page_count); tmp = _save_tmp(ctx, doc)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-numbered.pdf")],
                       details={"pages": total, "position": position})

def pdf_header_footer(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    header = str_param(params, "header", "", max_length=300) or ""
    footer = str_param(params, "footer", "", max_length=300) or ""
    if not header.strip() and not footer.strip():
        raise WorkerError(INVALID_INPUT, "متن سربرگ یا پابرگ رو بفرست؛ با | جداشون کن.")
    with _open_unlocked_pdf(ctx, 0) as doc:
        for i, page in enumerate(doc):
            ctx.check_deadline()
            if header.strip(): _stamp(page, header.replace("{page}", fa(i + 1)), "center_top")
            if footer.strip(): _stamp(page, footer.replace("{page}", fa(i + 1)), "center_bottom")
        total = int(doc.page_count); tmp = _save_tmp(ctx, doc)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-header-footer.pdf")], details={"pages": total})

def pdf_add_date(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    position = enum_param(params, "position", ("top_left", "top_right", "bottom_left", "bottom_right"), "top_left")
    text = str_param(params, "text", "", max_length=100) or jalali_today()
    with _open_unlocked_pdf(ctx, 0) as doc:
        for page in doc:
            ctx.check_deadline(); _stamp(page, text, position)
        total = int(doc.page_count); tmp = _save_tmp(ctx, doc)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-dated.pdf")],
                       details={"pages": total, "date": text})

def pdf_bates(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    prefix = str_param(params, "prefix", "", max_length=50) or ""
    start = int_param(params, "start", 1, minimum=0, maximum=10**9)
    width = int_param(params, "digits", 6, minimum=1, maximum=12) or 6
    position = enum_param(params, "position", ("bottom_right", "bottom_left", "top_right"), "bottom_right")
    with _open_unlocked_pdf(ctx, 0) as doc:
        for i, page in enumerate(doc):
            ctx.check_deadline()
            _stamp(page, f"{prefix}{start + i:0{width}d}", position, size=10)
        total = int(doc.page_count); tmp = _save_tmp(ctx, doc)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-bates.pdf")], details={"pages": total})

# ---------------------------------------------------------------- layout
def _sheet_doc(ctx: JobContext, doc: pymupdf.Document, order: list[int | None], cols: int, rows: int,
               landscape: bool = False) -> Path:
    per = cols * rows
    out = pymupdf.open()
    try:
        sw, sh = (842, 595) if landscape else (595, 842)
        margin, gap = 24.0, 12.0
        cw = (sw - 2 * margin - (cols - 1) * gap) / cols
        ch = (sh - 2 * margin - (rows - 1) * gap) / rows
        for s in range(0, len(order), per):
            ctx.check_deadline()
            sheet = out.new_page(width=sw, height=sh)
            for j, p in enumerate(order[s:s + per]):
                if p is None: continue
                r, c = divmod(j, cols)
                rect = pymupdf.Rect(margin + c * (cw + gap), margin + r * (ch + gap),
                                    margin + c * (cw + gap) + cw, margin + r * (ch + gap) + ch)
                sheet.show_pdf_page(rect, doc, p - 1, keep_proportion=True)
        return _save_tmp(ctx, out)
    finally:
        out.close()

def pdf_n_up(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    per = int_param(params, "per_sheet", 4, minimum=2, maximum=16) or 4
    grids = {2: (1, 2), 4: (2, 2), 6: (2, 3), 9: (3, 3), 16: (4, 4)}
    cols, rows = grids.get(per, (2, 2)); per = cols * rows
    with _open_unlocked_pdf(ctx, 0) as doc:
        total = int(doc.page_count)
        tmp = _sheet_doc(ctx, doc, list(range(1, total + 1)), cols, rows)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-{per}up.pdf")],
                       details={"pages_in": total, "per_sheet": per, "sheets": -(-total // per)})

def pdf_booklet(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    with _open_unlocked_pdf(ctx, 0) as doc:
        total = int(doc.page_count)
        padded = -(-total // 4) * 4
        pages: list[int | None] = [p if p <= total else None for p in range(1, padded + 1)]
        order: list[int | None] = []
        lo, hi = 0, padded - 1
        while lo < hi:
            order += [pages[hi], pages[lo], pages[lo + 1], pages[hi - 1]]
            lo += 2; hi -= 2
        tmp = _sheet_doc(ctx, doc, order, 2, 1, landscape=True)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-booklet.pdf")],
                       details={"pages_in": total, "sheets": padded // 2})

def pdf_crop_margins(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    mode = enum_param(params, "mode", ("crop", "margins", "resize_a4", "resize_a5", "resize_letter"), "crop")
    amount = number_param(params, "amount", 10.0, minimum=0.0, maximum=200.0)
    with _open_unlocked_pdf(ctx, 0) as doc:
        total = int(doc.page_count)
        if mode == "crop":
            frac = min(amount, 40.0) / 100.0
            for page in doc:
                ctx.check_deadline(); r = page.rect
                page.set_cropbox(pymupdf.Rect(r.x0 + r.width * frac, r.y0 + r.height * frac,
                                              r.x1 - r.width * frac, r.y1 - r.height * frac))
            tmp = _save_tmp(ctx, doc)
        else:
            sizes = {"resize_a4": (595, 842), "resize_a5": (420, 595), "resize_letter": (612, 792)}
            out = pymupdf.open()
            try:
                for i in range(total):
                    ctx.check_deadline(); src = doc[i].rect
                    if mode == "margins":
                        w, h = src.width + 2 * amount, src.height + 2 * amount
                        page = out.new_page(width=w, height=h)
                        page.show_pdf_page(pymupdf.Rect(amount, amount, amount + src.width, amount + src.height), doc, i)
                    else:
                        w, h = sizes[mode]
                        page = out.new_page(width=w, height=h)
                        page.show_pdf_page(pymupdf.Rect(24, 24, w - 24, h - 24), doc, i, keep_proportion=True)
                tmp = _save_tmp(ctx, out)
            finally:
                out.close()
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-{mode}.pdf")],
                       details={"pages": total, "mode": mode})

def pdf_flatten(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    dpi = int_param(params, "dpi", 200, minimum=72, maximum=400) or 200
    with _open_unlocked_pdf(ctx, 0) as doc:
        total = int(doc.page_count)
        out = pymupdf.open()
        try:
            for page in doc:
                ctx.check_deadline()
                pix = page.get_pixmap(dpi=dpi)
                if pix.width * pix.height > ctx.limits.max_pixels:
                    raise WorkerError(LIMIT_EXCEEDED, "صفحه برای تخت‌سازی بیش از حد بزرگ است.")
                new = out.new_page(width=page.rect.width, height=page.rect.height)
                new.insert_image(new.rect, stream=pix.tobytes("png"))
            tmp = _save_tmp(ctx, out)
        finally:
            out.close()
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-flattened.pdf")],
                       details={"pages": total, "dpi": dpi})

def pdf_redact(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    phrase = str_param(params, "text", required=True, allow_empty=False, max_length=500)
    assert phrase is not None
    hits = 0
    with _open_unlocked_pdf(ctx, 0) as doc:
        for page in doc:
            ctx.check_deadline()
            rects = page.search_for(phrase)
            for rect in rects:
                page.add_redact_annot(rect, fill=(0, 0, 0)); hits += 1
            if rects:
                page.apply_redactions()
        if not hits:
            raise WorkerError(INVALID_INPUT, "این عبارت توی PDF پیدا نشد؛ املاش رو بررسی کن و دوباره بفرست.")
        total = int(doc.page_count); tmp = _save_tmp(ctx, doc)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-redacted.pdf")],
                       details={"pages": total, "redactions": hits})

def _doc_text(ctx: JobContext, index: int) -> tuple[list[str], int]:
    with _open_unlocked_pdf(ctx, index) as doc:
        return [(doc[i].get_text("text") or "") for i in range(int(doc.page_count))], int(doc.page_count)

def pdf_compare(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    if len(ctx.input_paths) < 2:
        raise WorkerError(INVALID_INPUT, "برای مقایسه دو تا PDF لازم دارم؛ هر دو رو با هم بفرست.")
    a_pages, a_total = _doc_text(ctx, 0); b_pages, b_total = _doc_text(ctx, 1)
    a_words = " ".join(a_pages).split(); b_words = " ".join(b_pages).split()
    ratio = difflib.SequenceMatcher(None, a_words, b_words).ratio() if a_words or b_words else 1.0
    diff = list(difflib.unified_diff(" ".join(a_pages).splitlines(), " ".join(b_pages).splitlines(),
                                     fromfile="pdf-1", tofile="pdf-2", lineterm=""))[:400]
    report = (f"مقایسه دو PDF\n\nPDF اول: {fa(a_total)} صفحه، {fa(len(a_words))} کلمه\n"
              f"PDF دوم: {fa(b_total)} صفحه، {fa(len(b_words))} کلمه\n"
              f"شباهت متن: {fa(round(ratio * 100))}٪\n\n--- تفاوت‌ها ---\n" + "\n".join(diff))
    output = ctx.write_text("pdf-compare.txt", report, "text/plain", "text")
    return ToolOutcome(outputs=[output], details={"similarity": round(ratio, 4)})

def pdf_interleave(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    if len(ctx.input_paths) < 2:
        raise WorkerError(INVALID_INPUT, "برای یکی‌درمیان کردن، PDF روی صفحه‌ها و پشت صفحه‌ها رو با هم بفرست.")
    reverse_second = bool(params.get("reverse_second", True))
    docs = [_open_unlocked_pdf(ctx, 0), _open_unlocked_pdf(ctx, 1)]
    try:
        counts = [int(d.page_count) for d in docs]
        if sum(counts) > ctx.limits.max_pdf_pages:
            raise WorkerError(LIMIT_EXCEEDED, "تعداد کل صفحات از حد مجاز بیشتر است.")
        second = list(range(counts[1] - 1, -1, -1)) if reverse_second else list(range(counts[1]))
        out = pymupdf.open()
        try:
            for i in range(max(counts)):
                ctx.check_deadline()
                if i < counts[0]: out.insert_pdf(docs[0], from_page=i, to_page=i)
                if i < len(second): out.insert_pdf(docs[1], from_page=second[i], to_page=second[i])
            tmp = _save_tmp(ctx, out)
        finally:
            out.close()
    finally:
        for d in docs: d.close()
    return ToolOutcome(outputs=[_publish(ctx, tmp, "interleaved.pdf")], details={"pages": sum(counts)})

# ---------------------------------------------------------------- inspect
def pdf_inspect_plus(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    with open(path, "rb") as fh:
        head = fh.read(64).decode("latin-1", "ignore")
    version = head.splitlines()[0].strip() if head else "نامشخص"
    fonts: set[str] = set(); colors: set[str] = set(); words = 0; annots = 0; widgets = 0
    sizes: dict[str, int] = {}; attachments: list[tuple[str, bytes]] = []
    with _open_unlocked_pdf(ctx, 0) as doc:
        total = int(doc.page_count)
        for page in doc:
            ctx.check_deadline()
            words += len((page.get_text("text") or "").split())
            annots += len(list(page.annots() or [])); widgets += len(list(page.widgets() or []))
            sizes[f"{round(page.rect.width)}×{round(page.rect.height)}"] = sizes.get(f"{round(page.rect.width)}×{round(page.rect.height)}", 0) + 1
            for f in page.get_fonts(full=True):
                fonts.add(str(f[3] or f[4] or "نامشخص"))
            for img in page.get_images(full=True):
                colors.add(str(img[5] or "نامشخص"))
        toc = len(doc.get_toc() or [])
        for i in range(doc.embfile_count()):
            info = doc.embfile_info(i)
            attachments.append((str(info.get("filename") or f"attachment-{i+1}"), doc.embfile_get(i)))
        image_bytes = 0; font_bytes = 0
        for xref in range(1, doc.xref_length()):
            try:
                kind = doc.xref_get_key(xref, "Subtype")[1]
                length = doc.xref_stream_raw(xref)
                if kind == "/Image": image_bytes += len(length or b"")
                elif kind in ("/Type1", "/TrueType", "/Type0", "/CIDFontType2"): font_bytes += len(length or b"")
            except Exception:
                continue
    lines = [f"بررسی عمیق PDF: {path.name}", "",
             f"نسخه: {version}", f"صفحه‌ها: {fa(total)}", f"کلمه‌ها: {fa(words)}",
             f"حجم فایل: {fa(path.stat().st_size // 1024)} کیلوبایت",
             f"حجم عکس‌های داخل: {fa(image_bytes // 1024)} کیلوبایت",
             f"حجم فونت‌های داخل: {fa(font_bytes // 1024)} کیلوبایت", "",
             "ابعاد صفحه‌ها (پوینت): " + "، ".join(f"{fa(k)} ({fa(v)} صفحه)" for k, v in sizes.items()),
             "فونت‌ها: " + ("، ".join(sorted(fonts)) or "ندارد"),
             "فضای رنگ عکس‌ها: " + ("، ".join(sorted(colors)) or "عکسی ندارد"),
             f"فهرست مطالب: {fa(toc)} مورد", f"یادداشت‌ها: {fa(annots)}", f"فیلدهای فرم: {fa(widgets)}",
             f"پیوست‌ها: {fa(len(attachments))}"]
    outputs = [ctx.write_text(f"{path.stem}-inspect.txt", "\n".join(lines), "text/plain", "text")]
    if attachments:
        tmp = ctx.new_temp(".zip")
        with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zf:
            for name, data in attachments:
                zf.writestr(Path(name).name or "attachment", data)
        outputs.append(ctx.publish(tmp, f"{path.stem}-attachments.zip", "application/zip", "archive"))
    return ToolOutcome(outputs=outputs, details={"pages": total, "words": words, "attachments": len(attachments)})

# ---------------------------------------------------------------- convert
def pdf_from_images(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    if not ctx.input_paths:
        raise WorkerError(INVALID_INPUT, "عکس رو بفرست تا PDFش کنم.")
    out = pymupdf.open()
    try:
        for p in ctx.input_paths:
            ctx.check_deadline()
            try:
                with Image.open(p) as img:
                    img.load()
                    if img.width * img.height > ctx.limits.max_pixels:
                        raise WorkerError(LIMIT_EXCEEDED, "عکس بیش از حد بزرگ است.")
                    buf = io.BytesIO(); img.convert("RGB").save(buf, format="JPEG", quality=92)
                    w, h = img.width, img.height
            except WorkerError: raise
            except Exception as exc:
                raise WorkerError(UNSUPPORTED_FORMAT, "این فایل عکس معتبر نیست.") from exc
            pw, ph = 595.0, 842.0
            if w > h: pw, ph = ph, pw
            page = out.new_page(width=pw, height=ph)
            page.insert_image(pymupdf.Rect(24, 24, pw - 24, ph - 24), stream=buf.getvalue(), keep_proportion=True)
        tmp = _save_tmp(ctx, out)
    finally:
        out.close()
    return ToolOutcome(outputs=[_publish(ctx, tmp, "images.pdf")], details={"images": len(ctx.input_paths)})

def pdf_from_text(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    text = str_param(params, "text", "", max_length=200000) or ""
    if not text and ctx.input_paths:
        text = ctx.input_paths[0].read_text(encoding="utf-8", errors="replace")
    if not text.strip():
        raise WorkerError(INVALID_INPUT, "متن رو بفرست تا PDFش کنم.")
    markdown = bool(params.get("markdown"))
    W, H, margin = 1240, 1754, 110
    pages: list[Image.Image] = []
    page = Image.new("RGB", (W, H), (247, 240, 223)); y = margin
    def new_page() -> None:
        nonlocal page, y
        pages.append(page); page = Image.new("RGB", (W, H), (247, 240, 223)); y = margin
    for raw in text.splitlines():
        ctx.check_deadline()
        line = raw.strip()
        size = 34
        if markdown and line.startswith("#"):
            size = 52 if line.startswith("# ") else 42
            line = line.lstrip("#").strip()
        line = re.sub(r"(\*\*|__|\*|_|`)", "", line) if markdown else line
        if not line:
            y += 26; continue
        # wrap by words using rendered width estimate
        chunks, cur = [], ""
        for word in line.split():
            trial = f"{cur} {word}".strip()
            if len(trial) > 62 and cur:
                chunks.append(cur); cur = word
            else:
                cur = trial
        if cur: chunks.append(cur)
        for chunk in chunks:
            layer, _ = render_text_layer(chunk, font_size=size, color=(23, 50, 58), opacity=255,
                                         max_width=W - 2 * margin)
            if y + layer.height > H - margin: new_page()
            rtl = bool(re.search(r"[\u0600-\u06FF]", chunk))
            x = W - margin - layer.width if rtl else margin
            page.paste(layer, (x, y), layer); y += layer.height + 14
        y += 10
    pages.append(page)
    out = pymupdf.open()
    try:
        for img in pages:
            buf = io.BytesIO(); img.save(buf, format="JPEG", quality=90)
            p = out.new_page(width=595, height=842)
            p.insert_image(p.rect, stream=buf.getvalue())
        tmp = _save_tmp(ctx, out)
    finally:
        out.close()
    return ToolOutcome(outputs=[_publish(ctx, tmp, "text.pdf")], details={"pages": len(pages)})

_OFFICE_EXTS = {"docx", "pptx", "xlsx", "odt", "ods", "odp", "rtf", "html", "htm", "doc", "xls", "ppt"}
def pdf_office_to_pdf(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    ext = path.suffix.lower().lstrip(".")
    if ext not in _OFFICE_EXTS:
        raise WorkerError(UNSUPPORTED_FORMAT, "این فرمت رو نمی‌تونم به PDF تبدیل کنم؛ ورد، اکسل، پاورپوینت یا HTML بفرست.")
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice:
        raise WorkerError(PROCESSING_FAILED, "موتور تبدیل آفیس روی سرور نیست.")
    work = ctx.new_temp(directory=True)
    src = work / f"input.{ext}"
    data = path.read_bytes()
    if ext in ("html", "htm"):
        text = data.decode("utf-8", "replace")
        text = re.sub(r"(?is)<script.*?</script>|<iframe.*?</iframe>", "", text)
        text = re.sub(r"(?i)(src|href)\s*=\s*([\"'])(?:https?:)?//.*?\2", r"\1=\2\2", text)
        data = text.encode("utf-8")
    src.write_bytes(data)
    try:
        proc = subprocess.run(
            [soffice, "--headless", "--norestore", "--convert-to", "pdf", "--outdir", str(work), str(src)],
            capture_output=True, timeout=min(240, max(30, int(ctx.limits.timeout_seconds) - 10)),
            env={"HOME": str(work), "PATH": "/usr/bin:/bin:/usr/local/bin"})
    except subprocess.TimeoutExpired as exc:
        raise WorkerError(LIMIT_EXCEEDED, "تبدیل فایل آفیس بیش از حد طول کشید.") from exc
    made = work / "input.pdf"
    if proc.returncode != 0 or not made.is_file():
        raise WorkerError(PROCESSING_FAILED, "تبدیل این فایل به PDF نشد؛ فایل رو بررسی کن.")
    tmp = ctx.new_temp(".pdf"); shutil.copyfile(made, tmp)
    with pymupdf.open(str(tmp)) as doc:
        _validate_page_count(ctx, int(doc.page_count)); total = int(doc.page_count)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}.pdf")], details={"pages": total, "from": ext})

def pdf_to_html(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = _input_path(ctx, 0)
    parts = ["<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\">",
             f"<title>{html_lib.escape(path.stem)}</title>",
             "<style>body{font-family:sans-serif;background:#F7F0DF;color:#17323A;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.9}section{background:#fff;border-radius:14px;padding:24px;margin:18px 0}</style></head><body>"]
    with _open_unlocked_pdf(ctx, 0) as doc:
        total = int(doc.page_count)
        for i, page in enumerate(doc):
            ctx.check_deadline()
            parts.append(f"<section><h2>صفحه {fa(i + 1)}</h2>")
            for block in (page.get_text("text") or "").split("\n\n"):
                block = block.strip()
                if block:
                    parts.append(f"<p>{html_lib.escape(block).replace(chr(10), '<br>')}</p>")
            parts.append("</section>")
    parts.append("</body></html>")
    output = ctx.write_text(f"{path.stem}.html", "\n".join(parts), "text/html", "text")
    return ToolOutcome(outputs=[output], details={"pages": total})

# ---------------------------------------------------------------- secure
def pdf_restrict(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    from pypdf import PdfReader, PdfWriter
    from pypdf.constants import UserAccessPermissions as Perm
    path = _input_path(ctx, 0)
    preset = enum_param(params, "preset", ("no_print", "no_copy", "no_edit", "view_only"), "view_only")
    reader = PdfReader(str(path), strict=False)
    if reader.is_encrypted:
        raise WorkerError(WRONG_PASSWORD, "این PDF از قبل رمز دارد؛ اول بازش کن.")
    _validate_page_count(ctx, len(reader.pages))
    writer = PdfWriter()
    for page in reader.pages:
        ctx.check_deadline(); writer.add_page(page)
    allowed = Perm.PRINT | Perm.EXTRACT | Perm.MODIFY | Perm.ADD_OR_MODIFY | Perm.FILL_FORM_FIELDS
    if preset == "no_print": allowed &= ~Perm.PRINT
    elif preset == "no_copy": allowed &= ~Perm.EXTRACT
    elif preset == "no_edit": allowed &= ~(Perm.MODIFY | Perm.ADD_OR_MODIFY)
    else: allowed = Perm(0)
    writer.encrypt(user_password="", owner_password=secrets.token_urlsafe(24),
                   permissions_flag=allowed, algorithm="AES-256")
    tmp = ctx.new_temp(".pdf")
    with open(tmp, "wb") as fh: writer.write(fh)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-restricted.pdf")],
                       details={"preset": preset, "pages": len(reader.pages)})

def pdf_change_password(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    from pypdf import PdfReader, PdfWriter
    path = _input_path(ctx, 0)
    old = str_param(params, "old_password", required=True, allow_empty=False, max_length=200)
    new = str_param(params, "new_password", required=True, allow_empty=False, max_length=200)
    assert old is not None and new is not None
    reader = PdfReader(str(path), strict=False)
    if reader.is_encrypted and not reader.decrypt(old):
        raise WorkerError(WRONG_PASSWORD, "رمز فعلی PDF درست نیست.")
    _validate_page_count(ctx, len(reader.pages))
    writer = PdfWriter()
    for page in reader.pages:
        ctx.check_deadline(); writer.add_page(page)
    writer.encrypt(user_password=new, owner_password=new, algorithm="AES-256")
    tmp = ctx.new_temp(".pdf")
    with open(tmp, "wb") as fh: writer.write(fh)
    return ToolOutcome(outputs=[_publish(ctx, tmp, f"{path.stem}-new-password.pdf")],
                       details={"pages": len(reader.pages)})
