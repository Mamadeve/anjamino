"""CSV data tools: clean, convert to JSON, simple bar chart."""
from __future__ import annotations
import csv, io, json
from pathlib import Path
from typing import Any
from PIL import Image, ImageDraw
from ..contracts import JobContext, ToolOutcome
from ..errors import INVALID_INPUT, UNSUPPORTED_FORMAT, WorkerError
from ..safety import enum_param

def _rows(ctx):
    path = ctx.input_paths[0]
    if path.suffix.lower() not in {".csv", ".tsv", ".txt"}:
        raise WorkerError(UNSUPPORTED_FORMAT, "فعلاً فقط فایل CSV/TSV پشتیبانی می‌شه رفیق.")
    text = path.read_text(encoding="utf-8-sig", errors="strict") if True else ""
    delim = "\t" if path.suffix.lower() == ".tsv" else (csv.Sniffer().sniff(text[:4096], delimiters=",;\t").delimiter if text.strip() else ",")
    rows = [[c.strip() for c in r] for r in csv.reader(io.StringIO(text), delimiter=delim)]
    rows = [r for r in rows if any(r)]
    if not rows:
        raise WorkerError(INVALID_INPUT, "فایل داده خالیه.")
    return rows

def _stem(ctx): return Path(ctx.input_paths[0].name).stem or "data"

def data_clean(ctx, params):
    rows = _rows(ctx)
    seen, clean = set(), []
    for r in rows:
        key = tuple(r)
        if key not in seen:
            seen.add(key); clean.append(r)
    buf = io.StringIO(); csv.writer(buf).writerows(clean)
    out = ctx.write_text(f"{_stem(ctx)}-clean.csv", buf.getvalue(), "text/csv", "data")
    return ToolOutcome(outputs=[out], details={"rows_in": len(rows), "rows_out": len(clean)},
                       message_fa=f"پاک‌سازی شد 🧹\n{len(rows)} ردیف → {len(clean)} ردیف")

def data_convert(ctx, params):
    fmt = enum_param(params, "format", ["json", "csv"], default="json")
    rows = _rows(ctx)
    if fmt == "csv":
        buf = io.StringIO(); csv.writer(buf).writerows(rows)
        out = ctx.write_text(f"{_stem(ctx)}.csv", buf.getvalue(), "text/csv", "data")
    else:
        header, body = rows[0], rows[1:]
        records = [dict(zip(header, r + [""] * (len(header) - len(r)))) for r in body]
        out = ctx.write_text(f"{_stem(ctx)}.json", json.dumps(records, ensure_ascii=False, indent=2),
                             "application/json", "data")
    return ToolOutcome(outputs=[out], details={"rows": len(rows)}, message_fa="تبدیل شد 🧑‍💻")

def data_chart(ctx, params):
    rows = _rows(ctx)
    header, body = rows[0], rows[1:]
    col = None
    for i in range(len(header)):
        vals = []
        for r in body:
            try: vals.append(float(r[i].replace(",", "")))
            except Exception: vals = []; break
        if vals: col = (i, vals); break
    if col is None:
        raise WorkerError(INVALID_INPUT, "ستون عددی برای نمودار پیدا نشد.")
    idx, vals = col
    vals, labels = vals[:20], [r[0] if r else "" for r in body[:20]]
    w, h, pad = 960, 540, 60
    img = Image.new("RGB", (w, h), (250, 246, 238)); d = ImageDraw.Draw(img)
    peak = max(vals) or 1; bw = (w - 2 * pad) / max(len(vals), 1)
    for i, v in enumerate(vals):
        bh = (h - 2 * pad) * v / peak
        x0 = pad + i * bw + 4; x1 = pad + (i + 1) * bw - 4
        d.rectangle([x0, h - pad - bh, x1, h - pad], fill=(20, 92, 86))
        d.text((x0, h - pad + 8), str(labels[i])[:12], fill=(40, 40, 40))
    d.text((pad, 20), header[idx], fill=(40, 40, 40))
    tmp = ctx.new_temp(".png"); img.save(tmp, format="PNG")
    out = ctx.publish(tmp, f"{_stem(ctx)}-chart.png", "image/png", "image")
    return ToolOutcome(outputs=[out], details={"column": header[idx], "points": len(vals)},
                       message_fa="نمودار ساخته شد 📊")
