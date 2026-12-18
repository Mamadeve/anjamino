"""Wave 8 engines: redact, watermark removal, sprite, PDF sign/extract/presentation, font, textures."""
from __future__ import annotations
import io, json, math, random, re, zipfile
from pathlib import Path
from typing import Any
import numpy as np
import pymupdf
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from ..contracts import JobContext, ToolOutcome
from ..errors import INVALID_INPUT, UNSUPPORTED_FORMAT, WorkerError
from ..safety import enum_param, int_param, str_param
from .design import _rgb, _save, _stem
from .images import _fresh_visual, _load_image, render_text_layer
from .pdf_wave3 import fa, jalali_today

_FA = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")

def _region(params, w, h, default):
    raw = str_param(params, "region", "", max_length=100) or str_param(params, "text", "", max_length=100) or ""
    nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", raw.translate(_FA))]
    if len(nums) >= 4:
        x, y, rw, rh = nums[:4]
        if max(nums) <= 100: x, y, rw, rh = x*w/100, y*h/100, rw*w/100, rh*h/100
    else:
        x, y, rw, rh = default[0]*w, default[1]*h, default[2]*w, default[3]*h
    x0, y0 = max(0, int(x)), max(0, int(y))
    x1, y1 = min(w, int(x+rw)), min(h, int(y+rh))
    if x1-x0 < 4 or y1-y0 < 4: raise WorkerError(INVALID_INPUT, "ناحیه رو این‌جوری بفرست: x,y,عرض,ارتفاع به درصد؛ مثلاً ۱۰,۱۰,۴۰,۳۰")
    return x0, y0, x1, y1

def image_redact(ctx, params):
    img = _rgb(ctx); mode = enum_param(params, "mode", {"blur","pixelate","black"}, "blur")
    box = _region(params, img.width, img.height, (0.2,0.2,0.6,0.6))
    part = img.crop(box)
    if mode == "black": part = Image.new("RGB", part.size, (10,10,10))
    elif mode == "pixelate":
        small = part.resize((max(1,part.width//18), max(1,part.height//18)), Image.BILINEAR)
        part = small.resize(part.size, Image.NEAREST)
    else: part = part.filter(ImageFilter.GaussianBlur(max(6, part.width//25)))
    img.paste(part, box[:2])
    return _save(ctx, img, f"{_stem(ctx)}-redacted.png", msg="ناحیه پنهان شد ⬛\nاگه جای دقیق‌تری می‌خوای، ناحیه رو به درصد بفرست: x,y,عرض,ارتفاع")

def image_watermark_remove(ctx, params):
    img = _rgb(ctx); box = _region(params, img.width, img.height, (0.62,0.82,0.36,0.16))
    try:
        import cv2
        arr = cv2.cvtColor(np.asarray(img), cv2.COLOR_RGB2BGR)
        mask = np.zeros(arr.shape[:2], np.uint8); mask[box[1]:box[3], box[0]:box[2]] = 255
        out = cv2.inpaint(arr, mask, 7, cv2.INPAINT_TELEA)
        img = Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))
    except Exception:
        part = img.crop(box).filter(ImageFilter.GaussianBlur(18)); img.paste(part, box[:2])
    return _save(ctx, img, f"{_stem(ctx)}-clean.png", msg="واترمارک رو تا حد ممکن پاک کردم 🧼\nنتیجه تقریبیه؛ اگه جاش فرق داره ناحیه رو به درصد بفرست: x,y,عرض,ارتفاع")

def image_sprite_sheet(ctx, params):
    images = []
    path = ctx.input_paths[0]
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as zf:
            for info in zf.infolist():
                if info.is_dir() or info.file_size > 30*1024*1024: continue
                try:
                    im = Image.open(io.BytesIO(zf.read(info))); im.load()
                    images.append((Path(info.filename).stem, im.convert("RGBA")))
                except Exception: continue
                if len(images) >= 200: break
    else:
        images = [(_stem(ctx), _fresh_visual(_load_image(ctx)).convert("RGBA"))]
    if not images: raise WorkerError(UNSUPPORTED_FORMAT, "عکسی برای ساخت اسپرایت پیدا نشد رفیق.")
    cols = int_param(params, "cols", 0, minimum=0, maximum=50) or math.ceil(math.sqrt(len(images)))
    cell_w = max(im.width for _, im in images); cell_h = max(im.height for _, im in images)
    rows = math.ceil(len(images)/cols)
    sheet = Image.new("RGBA", (cols*cell_w, rows*cell_h), (0,0,0,0)); meta = {}; css = []
    for i, (name, im) in enumerate(images):
        x, y = (i % cols)*cell_w, (i//cols)*cell_h
        sheet.paste(im, (x, y)); meta[name] = {"x":x,"y":y,"width":im.width,"height":im.height}
        css.append(f".sprite-{re.sub(r'[^\\w-]','-',name)} {{ width:{im.width}px; height:{im.height}px; background-position:-{x}px -{y}px; }}")
    buf = io.BytesIO(); sheet.save(buf, "PNG")
    zbuf = io.BytesIO()
    with zipfile.ZipFile(zbuf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("sprite.png", buf.getvalue()); zf.writestr("sprite.json", json.dumps(meta, ensure_ascii=False, indent=2)); zf.writestr("sprite.css", "\n".join(css))
    out = ctx.write_bytes("sprite-sheet.zip", zbuf.getvalue(), "application/zip", "archive")
    return ToolOutcome(outputs=[out], details={"sprites": len(images)}, message_fa=f"برگه اسپرایت ساخته شد 🧩\n{fa(len(images))} عکس + فایل JSON و CSS داخل ZIP هست.")

def _open_pdf(ctx):
    try: doc = pymupdf.open(ctx.input_paths[0])
    except Exception: raise WorkerError(UNSUPPORTED_FORMAT, "این PDF باز نشد رفیق.")
    if doc.needs_pass: raise WorkerError(INVALID_INPUT, "این PDF رمز داره؛ اول رمزگشاییش کن.")
    return doc

def _publish_pdf(ctx, doc, name, msg, details=None):
    tmp = ctx.new_temp(".pdf"); doc.save(tmp, garbage=3, deflate=True); doc.close()
    out = ctx.publish(tmp, name, "application/pdf", "pdf")
    return ToolOutcome(outputs=[out], details=details or {}, message_fa=msg)

def pdf_sign(ctx, params):
    name = (str_param(params, "text", "", max_length=120) or "").strip()
    if not name: raise WorkerError(INVALID_INPUT, "اسم امضاکننده رو بفرست رفیق.")
    doc = _open_pdf(ctx); page = doc[-1]; r = page.rect
    layer, _ = render_text_layer(f"امضا: {name}\nتاریخ: {jalali_today()}", font_size=44, color=(11,79,92), opacity=255, max_width=520)
    tmp_img = ctx.new_temp(".png"); layer.save(tmp_img)
    page.insert_image(pymupdf.Rect(r.width*0.08, r.height*0.82, r.width*0.5, r.height*0.96), filename=str(tmp_img))
    return _publish_pdf(ctx, doc, f"{_stem(ctx)}-signed.pdf", "امضای تصویری روی صفحه آخر نشست ✍️\nاین امضای دیداریه، نه امضای دیجیتال رمزنگاری‌شده.")

def _png(img):
    b = io.BytesIO(); img.save(b, "PNG"); return b.getvalue()

def pdf_watermark_remove(ctx, params):
    target = (str_param(params, "text", "", max_length=200) or "").strip()
    doc = _open_pdf(ctx); removed = 0
    for page in doc:
        rects = []
        if target and target != "-":
            rects = page.search_for(target)
        else:
            d = page.get_text("dict")
            for block in d["blocks"]:
                for line in block.get("lines", []):
                    for span in line["spans"]:
                        color = span.get("color", 0)
                        r_, g_, b_ = (color>>16)&255, (color>>8)&255, color&255
                        if span["size"] >= 28 and abs(r_-g_)<25 and abs(g_-b_)<25 and r_ > 150:
                            rects.append(pymupdf.Rect(span["bbox"]))
        for rect in rects:
            page.add_redact_annot(rect); removed += 1
        if rects: page.apply_redactions()
    if not removed:
        doc.close(); raise WorkerError(INVALID_INPUT, "واترمارکی پیدا نشد رفیق؛ متن دقیق واترمارک رو بفرست تا حذفش کنم.")
    return _publish_pdf(ctx, doc, f"{_stem(ctx)}-clean.pdf", f"واترمارک حذف شد 🧼\n{fa(removed)} مورد پاک شد.", {"removed": removed})

def pdf_extract_images(ctx, params):
    doc = _open_pdf(ctx); zbuf = io.BytesIO(); count = 0; seen = set()
    with zipfile.ZipFile(zbuf, "w", zipfile.ZIP_DEFLATED) as zf:
        for pno, page in enumerate(doc, 1):
            for img in page.get_images(full=True):
                xref = img[0]
                if xref in seen: continue
                seen.add(xref)
                try:
                    pix = pymupdf.Pixmap(doc, xref)
                    if pix.n > 4: pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
                    count += 1; zf.writestr(f"page-{pno:03d}-image-{count:03d}.png", pix.tobytes("png"))
                except Exception: continue
    doc.close()
    if not count: raise WorkerError(INVALID_INPUT, "عکس داخلی‌ای توی این PDF پیدا نشد رفیق.")
    out = ctx.write_bytes(f"{_stem(ctx)}-images.zip", zbuf.getvalue(), "application/zip", "archive")
    return ToolOutcome(outputs=[out], details={"images": count}, message_fa=f"{fa(count)} عکس از PDF بیرون کشیدم 🖼")

def pdf_presentation(ctx, params):
    doc = _open_pdf(ctx); zbuf = io.BytesIO(); slides = []
    with zipfile.ZipFile(zbuf, "w", zipfile.ZIP_DEFLATED) as zf:
        for i, page in enumerate(doc, 1):
            pix = page.get_pixmap(dpi=130); name = f"slide-{i:03d}.png"
            zf.writestr(name, pix.tobytes("png")); slides.append(name)
            if i >= 200: break
        imgs = "\n".join(f'<section><img src="{s}"></section>' for s in slides)
        html = f"""<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>ارائه انجامینو</title>
<style>body{{margin:0;background:#0B4F5C;font-family:sans-serif}}section{{min-height:100vh;display:flex;align-items:center;justify-content:center}}img{{max-width:96vw;max-height:96vh;box-shadow:0 10px 40px #0008}}</style>
{imgs}<script>let i=0;const s=[...document.querySelectorAll('section')];addEventListener('keydown',e=>{{if(e.key==='ArrowLeft'||e.key===' ')i=Math.min(s.length-1,i+1);if(e.key==='ArrowRight')i=Math.max(0,i-1);s[i].scrollIntoView({{behavior:'smooth'}})}})</script></html>"""
        zf.writestr("index.html", html)
    doc.close()
    out = ctx.write_bytes(f"{_stem(ctx)}-presentation.zip", zbuf.getvalue(), "application/zip", "archive")
    return ToolOutcome(outputs=[out], details={"slides": len(slides)}, message_fa=f"ارائه آماده‌ست 🎞\n{fa(len(slides))} اسلاید؛ فایل index.html رو باز کن و با جهت‌نما جلو برو.")

def design_font_inspect(ctx, params):
    path = ctx.input_paths[0]
    if path.suffix.lower() not in {".ttf", ".otf", ".woff", ".woff2"}:
        raise WorkerError(UNSUPPORTED_FORMAT, "فایل فونت بفرست رفیق؛ TTF یا OTF.")
    name = path.stem; glyphs = ""
    try:
        from fontTools.ttLib import TTFont
        font = TTFont(str(path), fontNumber=0, lazy=True)
        for rec in font["name"].names:
            if rec.nameID == 4:
                name = rec.toUnicode(); break
        glyphs = f" · {fa(len(font.getGlyphOrder()))} گلیف"
        font.close()
    except Exception: pass
    img = Image.new("RGB", (1200, 760), (247,240,223)); draw = ImageDraw.Draw(img)
    try:
        big = ImageFont.truetype(str(path), 92); mid = ImageFont.truetype(str(path), 44); small = ImageFont.truetype(str(path), 30)
    except Exception: raise WorkerError(UNSUPPORTED_FORMAT, "این فونت خونده نشد رفیق.")
    draw.text((60,50), name[:40], font=mid, fill=(11,79,92))
    draw.text((60,150), "AaBbCcDdEeFfGg 0123456789", font=big, fill=(23,50,58))
    draw.text((60,300), "سلام دنیا، انجامینو اینجاست", font=big, fill=(23,50,58))
    draw.text((60,460), "The quick brown fox jumps over the lazy dog", font=mid, fill=(23,50,58))
    draw.text((60,560), "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz", font=small, fill=(90,90,90))
    return _save(ctx, img, f"{_stem(ctx)}-specimen.png", msg=f"نمونه فونت آماده‌ست 🔤\n{name}{glyphs}")

def design_noise_texture(ctx, params):
    size = int_param(params, "size", 1024, minimum=128, maximum=4096) or 1024
    kind = enum_param(params, "mode", {"gray","color","film"}, "gray")
    rng = np.random.default_rng()
    if kind == "color": arr = rng.integers(0, 256, (size, size, 3), dtype=np.uint8)
    elif kind == "film":
        base = np.full((size,size), 128, np.float32); arr = np.clip(base + rng.normal(0, 28, (size,size)), 0, 255).astype(np.uint8)
        arr = np.stack([arr]*3, -1)
    else:
        g = rng.integers(0, 256, (size, size), dtype=np.uint8); arr = np.stack([g]*3, -1)
    return _save(ctx, Image.fromarray(arr), "noise-texture.png", msg="بافت نویز ساخته شد 🎞")

def design_pattern_image(ctx, params):
    size = int_param(params, "size", 1024, minimum=128, maximum=4096) or 1024
    kind = enum_param(params, "mode", {"dots","stripes","grid","checker","diagonal"}, "dots")
    img = Image.new("RGB", (size, size), (247,240,223)); d = ImageDraw.Draw(img); teal, amber = (11,79,92), (227,154,45)
    step = max(24, size//16)
    if kind == "dots":
        for y in range(step//2, size, step):
            for x in range(step//2, size, step):
                r = step//5; d.ellipse([x-r,y-r,x+r,y+r], fill=teal if ((x+y)//step)%2 else amber)
    elif kind == "stripes":
        for x in range(0, size, step*2): d.rectangle([x,0,x+step,size], fill=teal)
    elif kind == "grid":
        for p in range(0, size+1, step): d.line([p,0,p,size], fill=teal, width=3); d.line([0,p,size,p], fill=teal, width=3)
    elif kind == "checker":
        for yy in range(size//step+1):
            for xx in range(size//step+1):
                if (xx+yy)%2: d.rectangle([xx*step,yy*step,(xx+1)*step,(yy+1)*step], fill=teal)
    else:
        for p in range(-size, size, step): d.line([p,0,p+size,size], fill=teal, width=max(4,step//4))
    return _save(ctx, img, f"pattern-{kind}.png", msg="الگو ساخته شد 🎨")
