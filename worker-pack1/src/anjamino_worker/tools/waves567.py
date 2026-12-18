"""Waves 5-7 engines: files, data, business documents, security, QR, barcode."""
from __future__ import annotations

import csv
import difflib
import hashlib
import io
import json
import re
import statistics
import zipfile
from collections import Counter, defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

import pymupdf
import qrcode
from PIL import Image, ImageDraw, ImageFont

from ..contracts import JobContext, ToolOutcome
from ..errors import INVALID_INPUT, LIMIT_EXCEEDED, UNSUPPORTED_FORMAT, WorkerError
from ..safety import enum_param, int_param, safe_archive_parts, str_param
from .images import render_text_layer
from .pdf_wave3 import fa, jalali_today

_FA_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
MAX_ZIP_ENTRIES = 5000
MAX_ZIP_TOTAL = 500 * 1024 * 1024


def _stem(ctx: JobContext) -> str:
    return Path(ctx.input_paths[0].name).stem or "file" if ctx.input_paths else "anjamino"


def _text_input(ctx: JobContext, params: dict[str, Any]) -> str:
    text = str_param(params, "text", "", max_length=200000) or ""
    if text:
        return text
    if ctx.input_paths:
        return ctx.input_paths[0].read_text(encoding="utf-8-sig", errors="replace")
    raise WorkerError(INVALID_INPUT, "متن رو بفرست رفیق.")


def _open_zip(ctx: JobContext) -> zipfile.ZipFile:
    path = ctx.input_paths[0]
    if not zipfile.is_zipfile(path):
        raise WorkerError(UNSUPPORTED_FORMAT, "این فایل ZIP معتبر نیست رفیق؛ یه فایل فشرده ZIP بفرست.")
    zf = zipfile.ZipFile(path)
    infos = zf.infolist()
    if len(infos) > MAX_ZIP_ENTRIES:
        zf.close()
        raise WorkerError(LIMIT_EXCEEDED, "تعداد فایل‌های داخل ZIP خیلی زیاده.")
    if sum(i.file_size for i in infos) > MAX_ZIP_TOTAL:
        zf.close()
        raise WorkerError(LIMIT_EXCEEDED, "حجم بازشده ZIP خیلی بزرگه.")
    return zf


def _safe_infos(zf: zipfile.ZipFile) -> list[zipfile.ZipInfo]:
    safe = []
    for info in zf.infolist():
        if info.is_dir():
            continue
        try:
            safe_archive_parts(info.filename)
        except Exception:
            continue
        safe.append(info)
    return safe


# ---------------------------------------------------------------- files
def file_zip_browse(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    page = int_param(params, "page", 1, minimum=1, maximum=10000) or 1
    per_page = 100
    with _open_zip(ctx) as zf:
        infos = zf.infolist()
        total_size = sum(i.file_size for i in infos)
        lines = [f"داخل {_stem(ctx)}.zip", f"{fa(len(infos))} مورد · حجم بازشده {fa(total_size // 1024)} کیلوبایت", ""]
        # tree-ish listing sorted by path
        entries = sorted(infos, key=lambda i: i.filename.lower())
        pages = max(1, (len(entries) + per_page - 1) // per_page)
        page = min(page, pages)
        for info in entries[(page - 1) * per_page: page * per_page]:
            depth = info.filename.rstrip("/").count("/")
            name = info.filename.rstrip("/").split("/")[-1] or info.filename
            icon = "📁" if info.is_dir() else "📄"
            size = "" if info.is_dir() else f" · {fa(info.file_size // 1024)} KB"
            lines.append(f"{'  ' * depth}{icon} {name}{size}")
        if pages > 1:
            lines += ["", f"صفحه {fa(page)} از {fa(pages)}"]
    out = ctx.write_text(f"{_stem(ctx)}-contents.txt", "\n".join(lines) + "\n")
    return ToolOutcome(outputs=[out], details={"entries": len(infos), "pages": pages},
                       message_fa=f"داخل ZIP رو دیدم 📂\n{fa(len(infos))} مورد داره.")


def file_duplicate_finder(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    groups: dict[str, list[tuple[str, int]]] = defaultdict(list)
    with _open_zip(ctx) as zf:
        for info in _safe_infos(zf):
            ctx.check_deadline()
            digest = hashlib.sha256()
            with zf.open(info) as fh:
                for chunk in iter(lambda: fh.read(1024 * 256), b""):
                    digest.update(chunk)
            groups[digest.hexdigest()].append((info.filename, info.file_size))
    dupes = {h: v for h, v in groups.items() if len(v) > 1}
    lines = [f"فایل‌های تکراری داخل {_stem(ctx)}.zip", ""]
    wasted = 0
    if not dupes:
        lines.append("هیچ فایل تکراری‌ای پیدا نشد ✅")
    for h, items in sorted(dupes.items(), key=lambda kv: -kv[1][0][1]):
        wasted += items[0][1] * (len(items) - 1)
        lines.append(f"🔁 {fa(len(items))} نسخه · هرکدوم {fa(items[0][1] // 1024)} KB · {h[:12]}…")
        lines += [f"   · {name}" for name, _ in items]
        lines.append("")
    if dupes:
        lines.append(f"حجم اضافه تکراری‌ها: {fa(wasted // 1024)} کیلوبایت")
    out = ctx.write_text(f"{_stem(ctx)}-duplicates.txt", "\n".join(lines) + "\n")
    return ToolOutcome(outputs=[out], details={"groups": len(dupes), "wasted_bytes": wasted},
                       message_fa="تکراری‌ها رو پیدا کردم 🔁" if dupes else "تکراری‌ای نبود ✅")


def file_hex_view(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    path = ctx.input_paths[0]
    limit = int_param(params, "bytes", 8192, minimum=64, maximum=262144) or 8192
    with open(path, "rb") as fh:
        data = fh.read(limit)
    total = path.stat().st_size
    lines = [f"نمای هگز {path.name}", f"حجم کل: {fa(total)} بایت · نمایش {fa(len(data))} بایت اول", ""]
    for off in range(0, len(data), 16):
        chunk = data[off:off + 16]
        hexpart = " ".join(f"{b:02x}" for b in chunk)
        text = "".join(chr(b) if 32 <= b < 127 else "·" for b in chunk)
        lines.append(f"{off:08x}  {hexpart:<47}  {text}")
    out = ctx.write_text(f"{_stem(ctx)}-hex.txt", "\n".join(lines) + "\n")
    return ToolOutcome(outputs=[out], details={"shown_bytes": len(data), "total_bytes": total},
                       message_fa="نمای هگز آماده‌ست 🔢")


def file_batch_rename_zip(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    pattern = (str_param(params, "pattern", "file-{n}", max_length=120) or "file-{n}").strip()
    pattern = re.sub(r"[/\\:*?\"<>|]", "-", pattern)
    if "{n}" not in pattern:
        pattern += "-{n}"
    tmp = ctx.new_temp(".zip")
    count = 0
    with _open_zip(ctx) as zf, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as out_zip:
        for info in _safe_infos(zf):
            ctx.check_deadline()
            count += 1
            ext = Path(info.filename).suffix
            folder = str(Path(info.filename).parent)
            base = pattern.replace("{n}", str(count)).replace("{name}", Path(info.filename).stem)
            new_name = f"{folder}/{base}{ext}" if folder not in (".", "") else f"{base}{ext}"
            with zf.open(info) as src, out_zip.open(new_name, "w") as dst:
                for chunk in iter(lambda: src.read(1024 * 256), b""):
                    dst.write(chunk)
    if not count:
        ctx.discard_temp(tmp)
        raise WorkerError(INVALID_INPUT, "داخل ZIP فایلی پیدا نشد.")
    out = ctx.publish(tmp, f"{_stem(ctx)}-renamed.zip", "application/zip", "archive")
    return ToolOutcome(outputs=[out], details={"renamed": count},
                       message_fa=f"{fa(count)} فایل تغییر نام داده شد ✏️")


# ---------------------------------------------------------------- data
def _read_table(ctx: JobContext) -> tuple[list[str], list[list[str]]]:
    path = ctx.input_paths[0]
    text = path.read_text(encoding="utf-8-sig", errors="replace")
    if path.suffix.lower() == ".json" or text.lstrip()[:1] in "[{":
        try:
            data = json.loads(text)
        except json.JSONDecodeError as exc:
            raise WorkerError(INVALID_INPUT, "JSON معتبر نیست رفیق.") from exc
        if isinstance(data, dict):
            data = [data]
        if not isinstance(data, list) or not data or not all(isinstance(r, dict) for r in data):
            raise WorkerError(INVALID_INPUT, "JSON باید لیستی از آبجکت‌ها باشه.")
        header: list[str] = []
        for row in data:
            for key in row:
                if key not in header:
                    header.append(key)
        return header, [[str(r.get(h, "")) for h in header] for r in data]
    delim = "\t" if path.suffix.lower() == ".tsv" else None
    if delim is None:
        try:
            delim = csv.Sniffer().sniff(text[:4096], delimiters=",;\t|").delimiter
        except csv.Error:
            delim = ","
    rows = [[c.strip() for c in r] for r in csv.reader(io.StringIO(text), delimiter=delim)]
    rows = [r for r in rows if any(r)]
    if len(rows) < 2:
        raise WorkerError(INVALID_INPUT, "فایل داده باید سرستون و حداقل یه ردیف داشته باشه.")
    width = max(len(r) for r in rows)
    rows = [r + [""] * (width - len(r)) for r in rows]
    return rows[0], rows[1:]


def _num(value: str) -> float | None:
    try:
        return float(value.translate(_FA_DIGITS).replace(",", "").replace("٬", "").replace("%", ""))
    except (ValueError, AttributeError):
        return None


def data_analyze(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    header, body = _read_table(ctx)
    lines = [f"تحلیل داده {_stem(ctx)}", f"{fa(len(body))} ردیف · {fa(len(header))} ستون", ""]
    dupes = len(body) - len({tuple(r) for r in body})
    lines.append(f"ردیف تکراری: {fa(dupes)}")
    for idx, name in enumerate(header):
        values = [r[idx] for r in body]
        missing = sum(1 for v in values if v == "")
        nums = [n for v in values if (n := _num(v)) is not None]
        lines += ["", f"📌 {name}"]
        lines.append(f"   خالی: {fa(missing)} · یکتا: {fa(len(set(values)))}")
        if nums and len(nums) >= max(2, len(values) // 2):
            lines.append(
                f"   عددی · کمینه {fa(round(min(nums), 2))} · بیشینه {fa(round(max(nums), 2))} · "
                f"میانگین {fa(round(statistics.mean(nums), 2))} · میانه {fa(round(statistics.median(nums), 2))} · "
                f"جمع {fa(round(sum(nums), 2))}")
            if len(nums) > 1:
                lines.append(f"   انحراف معیار: {fa(round(statistics.pstdev(nums), 2))}")
        else:
            top = Counter(v for v in values if v).most_common(3)
            if top:
                lines.append("   پرتکرارترین: " + "، ".join(f"{v} ({fa(c)})" for v, c in top))
    out = ctx.write_text(f"{_stem(ctx)}-analysis.txt", "\n".join(lines) + "\n")
    return ToolOutcome(outputs=[out], details={"rows": len(body), "columns": len(header), "duplicate_rows": dupes},
                       message_fa="تحلیل داده آماده‌ست 📊")


def _write_csv(ctx: JobContext, name: str, header: list[str], body: list[list[str]],
               delimiter: str = ",") -> Any:
    buf = io.StringIO()
    writer = csv.writer(buf, delimiter=delimiter)
    writer.writerow(header)
    writer.writerows(body)
    ext = "tsv" if delimiter == "\t" else "csv"
    return ctx.write_text(f"{name}.{ext}", buf.getvalue(), "text/csv", "data")


def data_transform(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    mode = enum_param(params, "mode",
                      ["sort", "filter", "split_column", "merge_columns", "delimiter", "to_tsv", "dedupe"],
                      default="sort")
    header, body = _read_table(ctx)
    column = str_param(params, "column", "", max_length=200) or ""
    value = str_param(params, "value", "", max_length=500) or ""
    idx = header.index(column) if column in header else 0
    if mode == "sort":
        body = sorted(body, key=lambda r: (_num(r[idx]) is None, _num(r[idx]) or 0, r[idx]))
        out = _write_csv(ctx, f"{_stem(ctx)}-sorted", header, body)
    elif mode == "filter":
        needle = value.lower()
        body = [r for r in body if needle in r[idx].lower()] if needle else body
        out = _write_csv(ctx, f"{_stem(ctx)}-filtered", header, body)
    elif mode == "dedupe":
        seen, kept = set(), []
        for r in body:
            if tuple(r) not in seen:
                seen.add(tuple(r)); kept.append(r)
        body = kept
        out = _write_csv(ctx, f"{_stem(ctx)}-deduped", header, body)
    elif mode == "split_column":
        sep = value or " "
        new_header = header[:idx] + [f"{header[idx]}_1", f"{header[idx]}_2"] + header[idx + 1:]
        new_body = []
        for r in body:
            parts = r[idx].split(sep, 1)
            new_body.append(r[:idx] + [parts[0], parts[1] if len(parts) > 1 else ""] + r[idx + 1:])
        header, body = new_header, new_body
        out = _write_csv(ctx, f"{_stem(ctx)}-split", header, body)
    elif mode == "merge_columns":
        other = header.index(value) if value in header else min(1, len(header) - 1)
        if other == idx:
            raise WorkerError(INVALID_INPUT, "دو ستون متفاوت انتخاب کن رفیق.")
        keep = [i for i in range(len(header)) if i != other]
        new_header = [header[i] if i != idx else f"{header[idx]} {header[other]}" for i in keep]
        body = [[f"{r[idx]} {r[other]}".strip() if i == idx else r[i] for i in keep] for r in body]
        header = new_header
        out = _write_csv(ctx, f"{_stem(ctx)}-merged", header, body)
    elif mode == "to_tsv":
        out = _write_csv(ctx, _stem(ctx), header, body, delimiter="\t")
    else:  # delimiter
        delim = {"semicolon": ";", "pipe": "|", "tab": "\t", "comma": ","}.get(value, ";")
        out = _write_csv(ctx, f"{_stem(ctx)}-delim", header, body, delimiter=delim)
    return ToolOutcome(outputs=[out], details={"mode": mode, "rows": len(body)},
                       message_fa="تبدیل داده انجام شد 🧑‍💻")


def _schema_of(value: Any) -> dict[str, Any]:
    if isinstance(value, dict):
        props = {k: _schema_of(v) for k, v in value.items()}
        return {"type": "object", "properties": props, "required": sorted(value.keys())}
    if isinstance(value, list):
        return {"type": "array", "items": _schema_of(value[0]) if value else {}}
    if isinstance(value, bool):
        return {"type": "boolean"}
    if isinstance(value, int):
        return {"type": "integer"}
    if isinstance(value, float):
        return {"type": "number"}
    if value is None:
        return {"type": "null"}
    return {"type": "string"}


def data_json_tools(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    mode = enum_param(params, "mode", ["schema", "validate", "diff", "stats"], default="schema")
    texts = []
    if ctx.input_paths:
        texts = [p.read_text(encoding="utf-8-sig", errors="replace") for p in ctx.input_paths[:2]]
    if not texts:
        texts = [_text_input(ctx, params)]
    try:
        first = json.loads(texts[0])
    except json.JSONDecodeError as exc:
        raise WorkerError(INVALID_INPUT, f"JSON معتبر نیست رفیق: خط {fa(exc.lineno)}") from exc
    if mode == "schema":
        out = ctx.write_json(f"{_stem(ctx)}-schema.json", _schema_of(first))
        msg = "اسکیمای JSON ساخته شد 🗂"
    elif mode == "validate":
        kind = type(first).__name__
        size = len(first) if isinstance(first, (list, dict)) else 1
        out = ctx.write_text(f"{_stem(ctx)}-valid.txt",
                             f"JSON معتبره ✅\nنوع ریشه: {kind}\nتعداد عضو: {fa(size)}\n")
        msg = "JSON معتبره ✅"
    elif mode == "stats":
        def walk(v: Any, depth: int = 0) -> tuple[int, int, int]:
            if isinstance(v, dict):
                sub = [walk(x, depth + 1) for x in v.values()] or [(0, depth, 0)]
                return 1 + sum(s[0] for s in sub), max(s[1] for s in sub), len(v) + sum(s[2] for s in sub)
            if isinstance(v, list):
                sub = [walk(x, depth + 1) for x in v] or [(0, depth, 0)]
                return 1 + sum(s[0] for s in sub), max(s[1] for s in sub), sum(s[2] for s in sub)
            return 1, depth, 0
        nodes, depth, keys = walk(first)
        out = ctx.write_text(f"{_stem(ctx)}-json-stats.txt",
                             f"گره‌ها: {fa(nodes)}\nعمق: {fa(depth)}\nکلیدها: {fa(keys)}\n")
        msg = "آمار JSON آماده‌ست 📊"
    else:  # diff
        if len(texts) < 2:
            raise WorkerError(INVALID_INPUT, "برای مقایسه، JSON دوم رو هم بفرست رفیق.")
        try:
            second = json.loads(texts[1])
        except json.JSONDecodeError as exc:
            raise WorkerError(INVALID_INPUT, "JSON دوم معتبر نیست رفیق.") from exc
        a = json.dumps(first, ensure_ascii=False, indent=2, sort_keys=True).splitlines()
        b = json.dumps(second, ensure_ascii=False, indent=2, sort_keys=True).splitlines()
        diff = "\n".join(difflib.unified_diff(a, b, "اول", "دوم", lineterm="")) or "دو JSON یکسانن ✅"
        out = ctx.write_text(f"{_stem(ctx)}-diff.txt", diff + "\n")
        msg = "مقایسه JSON آماده‌ست ⚖️"
    return ToolOutcome(outputs=[out], details={"mode": mode}, message_fa=msg)


# ---------------------------------------------------------------- business
_DOC_TITLES = {
    "invoice": "فاکتور فروش", "receipt": "رسید پرداخت", "quote": "پیش‌فاکتور",
    "bill": "صورتحساب", "expense": "گزارش هزینه", "packing": "لیست بسته‌بندی",
    "purchase": "سفارش خرید", "proforma": "پروفرما", "credit": "یادداشت بستانکاری",
}
_ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"]
_TEENS = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هیجده", "نوزده"]
_TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"]
_HUNDREDS = ["", "یکصد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"]
_SCALES = ["", "هزار", "میلیون", "میلیارد", "هزار میلیارد"]


def number_words_fa(n: int) -> str:
    if n == 0:
        return "صفر"
    sign = "منفی " if n < 0 else ""
    n = abs(n)
    groups, scale = [], 0
    while n:
        g, n = n % 1000, n // 1000
        if g:
            parts = []
            if g // 100:
                parts.append(_HUNDREDS[g // 100])
            rest = g % 100
            if 10 <= rest < 20:
                parts.append(_TEENS[rest - 10])
            else:
                if rest // 10:
                    parts.append(_TENS[rest // 10])
                if rest % 10:
                    parts.append(_ONES[rest % 10])
            groups.append(" و ".join(parts) + (f" {_SCALES[scale]}" if _SCALES[scale] else ""))
        scale += 1
        if scale >= len(_SCALES) and n:
            raise WorkerError(LIMIT_EXCEEDED, "مبلغ خیلی بزرگه رفیق.")
    return sign + " و ".join(reversed(groups))


def _money(value: Decimal) -> str:
    return fa(f"{int(value):,}".replace(",", "٬"))


def business_documents(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Persian RTL business PDF from structured lines.

    Input text format (one per line):
      فروشنده: نام | خریدار: نام | شماره: ۱۲۳   (optional meta, | separated)
      عنوان کالا | تعداد | قیمت واحد تومان
      مالیات: ۱۰   (optional VAT percent)
    """
    kind = enum_param(params, "kind", list(_DOC_TITLES), default="invoice") or "invoice"
    raw = _text_input(ctx, params)
    seller = buyer = number = ""
    vat_percent = Decimal(0)
    items: list[tuple[str, Decimal, Decimal]] = []
    for line in raw.splitlines():
        line = line.strip()
        if not line:
            continue
        low = line.translate(_FA_DIGITS)
        if line.startswith("مالیات"):
            m = re.search(r"[\d.]+", low)
            if m:
                vat_percent = Decimal(m.group())
            continue
        if any(k in line for k in ("فروشنده:", "خریدار:", "شماره:", "از:", "به:")):
            for part in line.split("|"):
                part = part.strip()
                for key, attr in (("فروشنده:", "seller"), ("از:", "seller"),
                                  ("خریدار:", "buyer"), ("به:", "buyer"), ("شماره:", "number")):
                    if part.startswith(key):
                        val = part[len(key):].strip()
                        if attr == "seller":
                            seller = val
                        elif attr == "buyer":
                            buyer = val
                        else:
                            number = val
            continue
        parts = [p.strip() for p in line.split("|")]
        if len(parts) >= 3:
            try:
                qty = Decimal(parts[1].translate(_FA_DIGITS).replace(",", "").replace("٬", ""))
                price = Decimal(parts[2].translate(_FA_DIGITS).replace(",", "").replace("٬", "")
                                .replace("تومان", "").strip())
            except InvalidOperation as exc:
                raise WorkerError(INVALID_INPUT,
                                  "هر ردیف رو این‌جوری بنویس رفیق: عنوان | تعداد | قیمت") from exc
            items.append((parts[0], qty, price))
        elif len(parts) == 2:
            try:
                price = Decimal(parts[1].translate(_FA_DIGITS).replace(",", "").replace("٬", "")
                                .replace("تومان", "").strip())
            except InvalidOperation as exc:
                raise WorkerError(INVALID_INPUT,
                                  "هر ردیف رو این‌جوری بنویس رفیق: عنوان | تعداد | قیمت") from exc
            items.append((parts[0], Decimal(1), price))
        else:
            items.append((line, Decimal(1), Decimal(0)))
    if not items:
        raise WorkerError(INVALID_INPUT, "حداقل یه ردیف بنویس رفیق: عنوان | تعداد | قیمت")
    subtotal = sum((q * p for _, q, p in items), Decimal(0))
    vat = (subtotal * vat_percent / 100).quantize(Decimal(1))
    total = subtotal + vat

    W, H, M = 1240, 1754, 100
    ink, teal, amber, cream = (23, 50, 58), (11, 79, 92), (227, 154, 45), (247, 240, 223)
    page = Image.new("RGB", (W, H), cream)
    draw = ImageDraw.Draw(page)
    draw.rectangle([0, 0, W, 190], fill=teal)
    draw.rectangle([0, 190, W, 202], fill=amber)

    def put(text: str, y: int, size: int = 34, color=ink, align: str = "right") -> int:
        layer, _ = render_text_layer(text, font_size=size, color=color, opacity=255,
                                     max_width=W - 2 * M)
        x = W - M - layer.width if align == "right" else M if align == "left" else (W - layer.width) // 2
        page.paste(layer, (x, y), layer)
        return y + layer.height + 16

    y = put(_DOC_TITLES[kind], 55, 58, (247, 240, 223), "center")
    y = 250
    meta = []
    if number:
        meta.append(f"شماره: {number}")
    meta.append(f"تاریخ: {jalali_today()}")
    y = put(" · ".join(meta), y, 32)
    if seller:
        y = put(f"فروشنده: {seller}", y, 34)
    if buyer:
        y = put(f"خریدار: {buyer}", y, 34)
    y += 20
    # table header
    draw.rectangle([M, y, W - M, y + 64], fill=teal)
    cols = [("مبلغ (تومان)", M + 10, "left"), ("قیمت واحد", 430, "left"),
            ("تعداد", 700, "left"), ("عنوان", W - M - 10, "right")]
    for label, x, align in cols:
        layer, _ = render_text_layer(label, font_size=30, color=(247, 240, 223), opacity=255)
        page.paste(layer, (x if align == "left" else x - layer.width, y + 12), layer)
    y += 84
    for i, (title, qty, price) in enumerate(items):
        if y > H - 420:
            break
        if i % 2 == 0:
            draw.rectangle([M, y - 6, W - M, y + 56], fill=(255, 252, 244))
        put(_money(qty * price), y, 32, ink, "left")
        layer, _ = render_text_layer(_money(price), font_size=32, color=ink, opacity=255)
        page.paste(layer, (430, y), layer)
        layer, _ = render_text_layer(fa(int(qty) if qty == int(qty) else str(qty)),
                                     font_size=32, color=ink, opacity=255)
        page.paste(layer, (700, y), layer)
        y = put(title, y, 32) + 6
    y += 16
    draw.line([M, y, W - M, y], fill=amber, width=4)
    y += 24
    y = put(f"جمع: {_money(subtotal)} تومان", y, 36)
    if vat_percent:
        y = put(f"مالیات بر ارزش افزوده ({fa(vat_percent)}٪): {_money(vat)} تومان", y, 34)
    y = put(f"مبلغ قابل پرداخت: {_money(total)} تومان", y, 42, teal)
    y = put(f"به حروف: {number_words_fa(int(total))} تومان", y, 32)
    put("ساخته‌شده با انجامینو 🧰", H - 110, 28, teal, "center")

    buf = io.BytesIO()
    page.save(buf, format="JPEG", quality=92)
    doc = pymupdf.open()
    try:
        pdf_page = doc.new_page(width=595, height=842)
        pdf_page.insert_image(pdf_page.rect, stream=buf.getvalue())
        tmp = ctx.new_temp(".pdf")
        doc.save(tmp)
    finally:
        doc.close()
    out = ctx.publish(tmp, f"{kind}.pdf", "application/pdf", "pdf")
    return ToolOutcome(outputs=[out],
                       details={"kind": kind, "items": len(items), "total_toman": int(total)},
                       message_fa=f"{_DOC_TITLES[kind]} آماده‌ست 🧾\nمبلغ کل: {_money(total)} تومان")


# ---------------------------------------------------------------- security
def security_text_redact(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    text = _text_input(ctx, params)
    counts: Counter[str] = Counter()

    def mask(pattern: str, label: str, repl: str, flags: int = 0) -> None:
        nonlocal text
        text, n = re.subn(pattern, repl, text, flags=flags)
        counts[label] += n

    mask(r"[\w.+-]+@[\w-]+\.[\w.-]+", "ایمیل", "[ایمیل حذف شد]")
    mask(r"(?:\+98|0098|0)?9\d{9}\b", "شماره موبایل", "[شماره حذف شد]")
    mask(r"\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b", "شماره کارت", "[کارت حذف شد]")
    mask(r"\bIR\d{24}\b", "شبا", "[شبا حذف شد]", re.IGNORECASE)
    mask(r"https?://[^\s]+[?&](?:token|key|password|secret)=[^\s&]+", "لینک حساس", "[لینک حذف شد]")
    mask(r"\b\d{10}\b", "کد ده‌رقمی", "[کد حذف شد]")
    summary = "، ".join(f"{k}: {fa(v)}" for k, v in counts.items() if v) or "چیزی برای پنهان‌کردن پیدا نشد"
    out = ctx.write_text("redacted.txt", text + "\n")
    return ToolOutcome(outputs=[out], details={"masked": dict(counts)},
                       message_fa=f"متن امن شد 🛡\n{summary}")


# ---------------------------------------------------------------- QR variants
def _qr_png(ctx: JobContext, payload: str, name: str) -> Any:
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=12, border=2)
    qr.add_data(payload)
    qr.make(fit=True)
    img = qr.make_image(fill_color=(11, 79, 92), back_color=(247, 240, 223)).convert("RGB")
    tmp = ctx.new_temp(".png")
    img.save(tmp, format="PNG")
    return ctx.publish(tmp, name, "image/png", "image")


def qr_wifi_vcard(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    mode = enum_param(params, "mode", ["wifi", "vcard"], default="wifi") or "wifi"
    raw = _text_input(ctx, params)
    parts = [p.strip() for p in raw.split("|")]
    if mode == "wifi":
        if len(parts) < 2 or not parts[0]:
            raise WorkerError(INVALID_INPUT, "این‌جوری بنویس رفیق: اسم شبکه | رمز")
        ssid, password = parts[0], parts[1]
        security = parts[2].upper() if len(parts) > 2 and parts[2].upper() in ("WPA", "WEP", "NOPASS") else "WPA"
        esc = lambda s: re.sub(r'([\\;,":])', r"\\\1", s)
        payload = f"WIFI:T:{security};S:{esc(ssid)};P:{esc(password)};;"
        out = _qr_png(ctx, payload, "wifi-qr.png")
        return ToolOutcome(outputs=[out], details={"mode": "wifi"},
                           message_fa="QR وای‌فای آماده‌ست 📶\n⚠️ هرکی اسکنش کنه به شبکه وصل می‌شه؛ جاهای عمومی نذارش.")
    if not parts[0]:
        raise WorkerError(INVALID_INPUT, "این‌جوری بنویس رفیق: نام | شماره | ایمیل")
    name = parts[0]
    phone = parts[1] if len(parts) > 1 else ""
    email = parts[2] if len(parts) > 2 else ""
    org = parts[3] if len(parts) > 3 else ""
    lines = ["BEGIN:VCARD", "VERSION:3.0", f"FN:{name}", f"N:{name};;;;"]
    if phone:
        lines.append(f"TEL;TYPE=CELL:{phone}")
    if email:
        lines.append(f"EMAIL:{email}")
    if org:
        lines.append(f"ORG:{org}")
    lines.append("END:VCARD")
    out = _qr_png(ctx, "\n".join(lines), "vcard-qr.png")
    return ToolOutcome(outputs=[out], details={"mode": "vcard"},
                       message_fa="QR کارت تماس آماده‌ست 📇")


# ---------------------------------------------------------------- barcode
_CODE128_PATTERNS = (
    "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 "
    "221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 "
    "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 "
    "212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 "
    "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 "
    "231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 "
    "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 "
    "112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 "
    "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 "
    "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 "
    "114131 311141 411131 211412 211214 211232 2331112"
).split()
_EAN_L = ["0001101", "0011001", "0010011", "0111101", "0100011",
          "0110001", "0101111", "0111011", "0110111", "0001011"]
_EAN_G = ["0100111", "0110011", "0011011", "0100001", "0011101",
          "0111001", "0000101", "0010001", "0001001", "0010111"]
_EAN_R = ["1110010", "1100110", "1101100", "1000010", "1011100",
          "1001110", "1010000", "1000100", "1001000", "1110100"]
_EAN_PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
               "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"]


def _draw_bars(ctx: JobContext, bits: str, label: str, name: str) -> Any:
    module, height, quiet = 4, 220, 40
    width = len(bits) * module + quiet * 2
    img = Image.new("RGB", (width, height + 90), (255, 255, 255))
    draw = ImageDraw.Draw(img)
    x = quiet
    for bit in bits:
        if bit == "1":
            draw.rectangle([x, 30, x + module - 1, 30 + height], fill=(23, 50, 58))
        x += module
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 34)
    except OSError:
        font = ImageFont.load_default()
    bbox = draw.textbbox((0, 0), label, font=font)
    draw.text(((width - (bbox[2] - bbox[0])) // 2, height + 42), label, fill=(23, 50, 58), font=font)
    tmp = ctx.new_temp(".png")
    img.save(tmp, format="PNG")
    return ctx.publish(tmp, name, "image/png", "image")


def barcode_generate(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    kind = enum_param(params, "kind", ["code128", "ean13", "upc"], default="code128") or "code128"
    raw = _text_input(ctx, params).strip().translate(_FA_DIGITS)
    if kind == "code128":
        if not raw or len(raw) > 80 or any(ord(c) < 32 or ord(c) > 126 for c in raw):
            raise WorkerError(INVALID_INPUT, "برای بارکد Code128 متن انگلیسی/عدد تا ۸۰ نویسه بفرست رفیق.")
        values = [104] + [ord(c) - 32 for c in raw]
        checksum = (values[0] + sum(i * v for i, v in enumerate(values[1:], 1))) % 103
        values += [checksum, 106]
        bits = ""
        for v in values:
            pattern = _CODE128_PATTERNS[v]
            for i, w in enumerate(pattern):
                bits += ("1" if i % 2 == 0 else "0") * int(w)
        out = _draw_bars(ctx, bits, raw, "barcode-code128.png")
        return ToolOutcome(outputs=[out], details={"kind": kind}, message_fa="بارکد آماده‌ست 🏷")
    digits = re.sub(r"\D", "", raw)
    need = 12 if kind == "ean13" else 11
    if len(digits) == need + 1:
        digits = digits[:need]
    if len(digits) != need:
        raise WorkerError(INVALID_INPUT,
                          f"برای {'EAN-13' if kind == 'ean13' else 'UPC'} دقیقاً {fa(need)} رقم بفرست رفیق.")
    if kind == "upc":
        digits = "0" + digits
    check = (10 - sum(int(d) * (1 if i % 2 == 0 else 3) for i, d in enumerate(digits)) % 10) % 10
    full = digits + str(check)
    parity = _EAN_PARITY[int(full[0])]
    bits = "101"
    for i, d in enumerate(full[1:7]):
        bits += (_EAN_L if parity[i] == "L" else _EAN_G)[int(d)]
    bits += "01010"
    for d in full[7:]:
        bits += _EAN_R[int(d)]
    bits += "101"
    out = _draw_bars(ctx, bits, full, f"barcode-{kind}.png")
    return ToolOutcome(outputs=[out], details={"kind": kind, "code": full},
                       message_fa=f"بارکد آماده‌ست 🏷\nکد کامل: {fa(full)}")


# ---------------------------------------------------------------- image extras
def image_contact_sheet(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    from .images import _load_image
    if len(ctx.input_paths) < 1:
        raise WorkerError(INVALID_INPUT, "عکس رو بفرست رفیق.")
    cols = int_param(params, "cols", 3, minimum=1, maximum=8) or 3
    cell, pad, label_h = 360, 16, 44
    images = []
    for i in range(min(len(ctx.input_paths), 24)):
        img = _load_image(ctx, i).convert("RGB")
        img.thumbnail((cell, cell))
        images.append((ctx.input_paths[i].name, img))
    rows = (len(images) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (cell + pad) + pad, rows * (cell + label_h + pad) + pad),
                      (247, 240, 223))
    draw = ImageDraw.Draw(sheet)
    for i, (name, img) in enumerate(images):
        x = pad + (i % cols) * (cell + pad)
        y = pad + (i // cols) * (cell + label_h + pad)
        sheet.paste(img, (x + (cell - img.width) // 2, y + (cell - img.height) // 2))
        draw.rectangle([x, y, x + cell, y + cell], outline=(11, 79, 92), width=3)
        layer, _ = render_text_layer(name[:40], font_size=26, color=(23, 50, 58), opacity=255,
                                     max_width=cell)
        sheet.paste(layer, (x + (cell - layer.width) // 2, y + cell + 6), layer)
    tmp = ctx.new_temp(".png")
    sheet.save(tmp, format="PNG")
    out = ctx.publish(tmp, "contact-sheet.png", "image/png", "image")
    return ToolOutcome(outputs=[out], details={"images": len(images)},
                       message_fa="برگه تماس آماده‌ست 🖼")


def code_to_image(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    code = _text_input(ctx, params)
    lines = code.splitlines()[:60] or [""]
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 30)
    except OSError:
        font = ImageFont.load_default()
    scratch = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    width = max(640, max(scratch.textlength(l.expandtabs(4), font=font) for l in lines) + 120)
    width = min(int(width), 2400)
    line_h, pad = 44, 56
    height = pad * 2 + line_h * len(lines) + 40
    img = Image.new("RGB", (width, height), (23, 50, 58))
    draw = ImageDraw.Draw(img)
    for i, color in enumerate([(227, 154, 45), (247, 240, 223), (90, 160, 140)]):
        draw.ellipse([pad + i * 42, 28, pad + i * 42 + 26, 54], fill=color)
    y = pad + 40
    for line in lines:
        draw.text((pad, y), line.expandtabs(4)[:160], fill=(247, 240, 223), font=font)
        y += line_h
    tmp = ctx.new_temp(".png")
    img.save(tmp, format="PNG")
    out = ctx.publish(tmp, "code.png", "image/png", "image")
    return ToolOutcome(outputs=[out], details={"lines": len(lines)},
                       message_fa="عکس کد آماده‌ست 🧑‍💻")
