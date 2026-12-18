"""Wave 2 image/design engines: effects, frames, palette, social, SVG."""
from __future__ import annotations
import colorsys, io, math, random, re, zipfile
from pathlib import Path
from typing import Any
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
from ..contracts import JobContext, ToolOutcome
from ..errors import INVALID_INPUT, UNSUPPORTED_FORMAT, WorkerError
from ..safety import enum_param, int_param, number_param, str_param
from .images import _fresh_visual, _load_image, parse_color, render_text_layer, rgb_to_hex

def _stem(ctx, i=0):
    return Path(ctx.input_paths[i].name).stem or "image" if ctx.input_paths else "image"

def _rgb(ctx, i=0):
    img = _fresh_visual(_load_image(ctx, i))
    if img.mode == "RGBA":
        bg = Image.new("RGB", img.size, (255, 255, 255)); bg.paste(img, mask=img.getchannel("A")); return bg
    return img.convert("RGB")

def _rgba(ctx, i=0):
    return _fresh_visual(_load_image(ctx, i)).convert("RGBA")

def _save(ctx, img, name, fmt="PNG", msg="انجام شد ✅", details=None, quality=92):
    ext = {"PNG": "png", "JPEG": "jpg", "WEBP": "webp"}[fmt]
    tmp = ctx.new_temp("." + ext)
    if fmt == "JPEG":
        img.convert("RGB").save(tmp, format="JPEG", quality=quality, optimize=True)
    elif fmt == "WEBP":
        img.save(tmp, format="WEBP", quality=quality, method=6)
    else:
        img.save(tmp, format="PNG")
    mime = {"PNG": "image/png", "JPEG": "image/jpeg", "WEBP": "image/webp"}[fmt]
    out = ctx.publish(tmp, name, mime, "image")
    return ToolOutcome(outputs=[out], details=details or {"width": img.width, "height": img.height}, message_fa=msg)

def _arr(img): return np.asarray(img).astype(np.float32)
def _img(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

# --- effects -------------------------------------------------------------
def image_effects(ctx, params):
    effect = enum_param(params, "effect", ["grayscale","sepia","invert","duotone","posterize","threshold","emboss","edge","sketch","halftone","pixelate","colorize","vignette","grain","blur","sharpen","gamma","hue","solarize"], default="grayscale")
    img = _rgb(ctx); a = _arr(img); gray = a @ [0.299, 0.587, 0.114]
    if effect == "grayscale": out = Image.fromarray(gray.astype(np.uint8)).convert("RGB")
    elif effect == "sepia":
        m = np.array([[0.393,0.769,0.189],[0.349,0.686,0.168],[0.272,0.534,0.131]])
        out = _img(a @ m.T)
    elif effect == "invert": out = _img(255 - a)
    elif effect == "duotone":
        lo = np.array(parse_color(params, "shadow", "#0B4F5C"), np.float32)
        hi = np.array(parse_color(params, "highlight", "#F7F0DF"), np.float32)
        t = (gray / 255.0)[..., None]; out = _img(lo * (1 - t) + hi * t)
    elif effect == "posterize": out = ImageOps.posterize(img, int_param(params, "bits", 3, minimum=1, maximum=7))
    elif effect == "threshold":
        cut = int_param(params, "cutoff", 128, minimum=0, maximum=255)
        out = Image.fromarray(np.where(gray >= cut, 255, 0).astype(np.uint8)).convert("RGB")
    elif effect == "emboss": out = img.convert("L").filter(ImageFilter.EMBOSS).convert("RGB")
    elif effect == "edge": out = ImageOps.invert(img.convert("L").filter(ImageFilter.FIND_EDGES)).convert("RGB")
    elif effect == "sketch":
        inv = ImageOps.invert(Image.fromarray(gray.astype(np.uint8))).filter(ImageFilter.GaussianBlur(8))
        base = gray; blur = np.asarray(inv).astype(np.float32)
        out = _img(np.where(blur >= 255, 255, base * 255.0 / np.maximum(1.0, 255.0 - blur)))
    elif effect == "halftone":
        cell = int_param(params, "cell", 8, minimum=3, maximum=32)
        small = Image.fromarray(gray.astype(np.uint8)).resize((max(1, img.width // cell), max(1, img.height // cell)))
        out = Image.new("RGB", img.size, (255, 255, 255)); d = ImageDraw.Draw(out)
        px = np.asarray(small)
        for y in range(px.shape[0]):
            for x in range(px.shape[1]):
                r = (1 - px[y, x] / 255.0) * cell / 2
                if r > 0.4:
                    cx, cy = x * cell + cell / 2, y * cell + cell / 2
                    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(20, 20, 20))
    elif effect == "pixelate":
        block = int_param(params, "block", 12, minimum=2, maximum=128)
        out = img.resize((max(1, img.width // block), max(1, img.height // block)), Image.BILINEAR).resize(img.size, Image.NEAREST)
    elif effect == "colorize":
        tint = np.array(parse_color(params, "color", "#E39A2D"), np.float32) / 255.0
        out = _img(gray[..., None] * tint)
    elif effect == "vignette":
        y, x = np.mgrid[0:img.height, 0:img.width]
        dist = np.sqrt(((x - img.width / 2) / max(img.width / 2, 1)) ** 2 + ((y - img.height / 2) / max(img.height / 2, 1)) ** 2)
        out = _img(a * np.clip(1.15 - 0.75 * dist ** 2, 0.15, 1)[..., None])
    elif effect == "grain":
        rng = np.random.default_rng(int_param(params, "seed", 7))
        out = _img(a + rng.normal(0, number_param(params, "amount", 18, minimum=1, maximum=80), a.shape[:2])[..., None])
    elif effect == "blur": out = img.filter(ImageFilter.GaussianBlur(number_param(params, "radius", 6, minimum=0.5, maximum=60)))
    elif effect == "sharpen": out = ImageEnhance.Sharpness(img).enhance(number_param(params, "amount", 2.2, minimum=1, maximum=6))
    elif effect == "gamma":
        g = number_param(params, "gamma", 0.65, minimum=0.1, maximum=4)
        out = _img(255.0 * (a / 255.0) ** g)
    elif effect == "hue":
        shift = number_param(params, "degrees", 90, minimum=-360, maximum=360) / 360.0
        hsv = np.asarray(img.convert("HSV")).astype(np.float32)
        hsv[..., 0] = (hsv[..., 0] + shift * 255) % 255
        out = Image.fromarray(hsv.astype(np.uint8), "HSV").convert("RGB")
    else:  # solarize
        cut = int_param(params, "cutoff", 128, minimum=0, maximum=255)
        out = _img(np.where(a >= cut, 255 - a, a))
    return _save(ctx, out, f"{_stem(ctx)}-{effect}.png", msg="افکت اعمال شد ✨", details={"effect": effect, "width": out.width, "height": out.height})

# --- frames / shapes -----------------------------------------------------
def image_border_frame(ctx, params):
    mode = enum_param(params, "mode", ["border", "rounded", "circle"], default="border")
    img = _rgba(ctx)
    if mode == "border":
        size = int_param(params, "size", max(8, img.width // 40), minimum=1, maximum=400)
        color = parse_color(params, "color", "#0B4F5C") + (255,)
        out = Image.new("RGBA", (img.width + 2 * size, img.height + 2 * size), color)
        out.paste(img, (size, size), img)
    elif mode == "rounded":
        radius = int_param(params, "radius", max(12, min(img.size) // 8), minimum=1, maximum=1000)
        mask = Image.new("L", img.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius, fill=255)
        out = img.copy(); out.putalpha(mask)
    else:
        side = min(img.size)
        out = ImageOps.fit(img, (side, side))
        mask = Image.new("L", (side, side), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, side - 1, side - 1], fill=255)
        out.putalpha(mask)
    return _save(ctx, out, f"{_stem(ctx)}-{mode}.png", msg="قاب ساخته شد 🖼", details={"mode": mode})

def image_split_grid(ctx, params):
    cols = int_param(params, "cols", 2, minimum=1, maximum=10)
    rows = int_param(params, "rows", 2, minimum=1, maximum=10)
    img = _rgba(ctx); outputs = []
    for r in range(rows):
        for c in range(cols):
            box = (c * img.width // cols, r * img.height // rows, (c + 1) * img.width // cols, (r + 1) * img.height // rows)
            tile = img.crop(box); tmp = ctx.new_temp(".png"); tile.save(tmp, format="PNG")
            outputs.append(ctx.publish(tmp, f"{_stem(ctx)}-{r+1}-{c+1}.png", "image/png", "image"))
    return ToolOutcome(outputs=outputs, details={"cols": cols, "rows": rows, "tiles": len(outputs)},
                       message_fa=f"عکس به {len(outputs)} تکه تقسیم شد ✂️")

def image_combine(ctx, params):
    if len(ctx.input_paths) < 2:
        raise WorkerError(INVALID_INPUT, "برای کنار هم گذاشتن، دو عکس لازم دارم رفیق؛ فعلاً فقط یکی گرفتم.")
    mode = enum_param(params, "mode", ["side", "stack"], default="side")
    imgs = [_rgba(ctx, i) for i in range(min(len(ctx.input_paths), 10))]
    if mode == "side":
        h = max(i.height for i in imgs)
        imgs = [i.resize((max(1, round(i.width * h / i.height)), h)) for i in imgs]
        out = Image.new("RGBA", (sum(i.width for i in imgs), h), (255, 255, 255, 255)); x = 0
        for i in imgs: out.paste(i, (x, 0), i); x += i.width
    else:
        w = max(i.width for i in imgs)
        imgs = [i.resize((w, max(1, round(i.height * w / i.width)))) for i in imgs]
        out = Image.new("RGBA", (w, sum(i.height for i in imgs)), (255, 255, 255, 255)); y = 0
        for i in imgs: out.paste(i, (0, y), i); y += i.height
    return _save(ctx, out, f"{_stem(ctx)}-combined.png", msg="عکس‌ها کنار هم چیده شدن 🧩", details={"count": len(imgs)})

def image_compare(ctx, params):
    if len(ctx.input_paths) < 2:
        raise WorkerError(INVALID_INPUT, "برای مقایسه دو عکس لازم دارم رفیق؛ فعلاً فقط یکی گرفتم.")
    a, b = _rgb(ctx, 0), _rgb(ctx, 1)
    if b.size != a.size: b = b.resize(a.size)
    diff = np.abs(_arr(a) - _arr(b))
    mean = float(diff.mean()); changed = float((diff.max(axis=2) > 12).mean() * 100)
    out = _img(np.clip(diff * 3, 0, 255))
    return _save(ctx, out, f"{_stem(ctx)}-diff.png",
                 msg=f"مقایسه انجام شد 🔍\nمیانگین تفاوت: {mean:.1f}\nپیکسل‌های تغییرکرده: {changed:.1f}٪",
                 details={"mean_diff": round(mean, 3), "changed_percent": round(changed, 3)})

# --- palette / ascii / blindness -----------------------------------------
def image_palette(ctx, params):
    count = int_param(params, "count", 6, minimum=2, maximum=12)
    img = _rgb(ctx).resize((160, max(1, round(160 * _rgb(ctx).height / _rgb(ctx).width)))) if False else _rgb(ctx)
    small = img.copy(); small.thumbnail((200, 200))
    q = small.quantize(colors=count, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette(); counts = sorted(q.getcolors() or [], reverse=True)
    colors = []
    for n, idx in counts[:count]:
        rgb = tuple(pal[idx * 3: idx * 3 + 3]); colors.append((rgb, n))
    total = sum(n for _, n in colors) or 1
    lines = ["پالت رنگ عکس 🎨", ""]
    css = [":root {"]
    for i, (rgb, n) in enumerate(colors, 1):
        lines.append(f"{rgb_to_hex(rgb).upper()} · {n * 100 / total:.0f}٪")
        css.append(f"  --color-{i}: {rgb_to_hex(rgb)};")
    css.append("}")
    sw = Image.new("RGB", (120 * len(colors), 160), (255, 255, 255)); d = ImageDraw.Draw(sw)
    for i, (rgb, _) in enumerate(colors):
        d.rectangle([i * 120, 0, (i + 1) * 120, 110], fill=rgb)
        d.text((i * 120 + 8, 122), rgb_to_hex(rgb).upper(), fill=(30, 30, 30))
    tmp = ctx.new_temp(".png"); sw.save(tmp, format="PNG")
    out1 = ctx.publish(tmp, f"{_stem(ctx)}-palette.png", "image/png", "image")
    out2 = ctx.write_text(f"{_stem(ctx)}-palette.css", "\n".join(css), "text/css", "data")
    return ToolOutcome(outputs=[out1, out2], details={"colors": [rgb_to_hex(c) for c, _ in colors]},
                       message_fa="\n".join(lines))

def image_ascii(ctx, params):
    width = int_param(params, "width", 80, minimum=20, maximum=200)
    img = _rgb(ctx); h = max(1, round(width * img.height / img.width * 0.5))
    gray = np.asarray(img.convert("L").resize((width, h))).astype(np.float32)
    chars = "@%#*+=-:. "
    lines = ["".join(chars[min(len(chars) - 1, int(v / 256 * len(chars)))] for v in row) for row in gray]
    out = ctx.write_text(f"{_stem(ctx)}-ascii.txt", "\n".join(lines), "text/plain", "text")
    return ToolOutcome(outputs=[out], details={"width": width, "height": h}, message_fa="آسکی‌آرت ساخته شد 🔤")

_CB = {
    "protanopia": [[0.567,0.433,0],[0.558,0.442,0],[0,0.242,0.758]],
    "deuteranopia": [[0.625,0.375,0],[0.7,0.3,0],[0,0.3,0.7]],
    "tritanopia": [[0.95,0.05,0],[0,0.433,0.567],[0,0.475,0.525]],
    "achromatopsia": [[0.299,0.587,0.114]] * 3,
}
def image_color_blindness(ctx, params):
    kind = enum_param(params, "kind", list(_CB), default="deuteranopia")
    out = _img(_arr(_rgb(ctx)) @ np.array(_CB[kind], np.float32).T)
    return _save(ctx, out, f"{_stem(ctx)}-{kind}.png", msg="شبیه‌سازی دید رنگی ساخته شد 👁", details={"kind": kind})

# --- background ------------------------------------------------------------
def image_background_remove(ctx, params):
    mode = enum_param(params, "mode", ["white", "solid", "green", "signature"], default="white")
    tol = number_param(params, "tolerance", 42, minimum=5, maximum=160)
    img = _rgb(ctx); a = _arr(img)
    if mode == "white": target = np.array([255, 255, 255], np.float32)
    elif mode == "green": target = np.array([0, 200, 0], np.float32)
    elif mode == "signature": target = np.array([255, 255, 255], np.float32)
    else:
        corners = np.stack([a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]])
        target = np.median(corners, axis=0)
    if mode == "green":
        dist = np.maximum(0, a[..., 1] - np.maximum(a[..., 0], a[..., 2])) * 2.2
        alpha = np.clip(255 - np.maximum(0, dist - 30) * 4, 0, 255)
        spill = alpha < 255
        a[..., 1] = np.where(spill, np.minimum(a[..., 1], (a[..., 0] + a[..., 2]) / 2), a[..., 1])
    else:
        dist = np.sqrt(((a - target) ** 2).sum(axis=2))
        alpha = np.clip((dist - tol * 0.45) / max(tol, 1) * 255, 0, 255)
    if mode == "signature":
        gray = a @ [0.299, 0.587, 0.114]
        alpha = np.clip((235 - gray) * 4, 0, 255)
        a = np.zeros_like(a)
    out = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha]).astype(np.uint8), "RGBA")
    return _save(ctx, out, f"{_stem(ctx)}-nobg.png", msg="پس‌زمینه حذف شد ✂️", details={"mode": mode})

# --- text on image ---------------------------------------------------------
def image_meme_caption(ctx, params):
    mode = enum_param(params, "mode", ["meme", "caption", "text"], default="meme")
    top = str_param(params, "top", "") or ""
    bottom = str_param(params, "bottom", "") or ""
    text = str_param(params, "text", "") or top or bottom
    if not (top or bottom or text):
        raise WorkerError(INVALID_INPUT, "متن رو نفرستادی رفیق؛ متنت رو بفرست تا روی عکس بذارم.")
    img = _rgba(ctx)
    if mode == "caption":
        bar_h = max(60, img.height // 6)
        out = Image.new("RGBA", (img.width, img.height + bar_h), (247, 240, 223, 255))
        out.paste(img, (0, 0), img)
        layer, _ = render_text_layer(text, font_size=bar_h * 0.42, color=(23, 50, 58), opacity=255, max_width=int(img.width * 0.92), max_height=int(bar_h * 0.9))
        out.alpha_composite(layer, ((img.width - layer.width) // 2, img.height + (bar_h - layer.height) // 2))
        return _save(ctx, out, f"{_stem(ctx)}-caption.png", msg="کپشن اضافه شد 💬")
    out = img.copy()
    size = max(24, img.width // 11)
    for value, at_top in ((top or (text if mode == "text" else ""), True), (bottom, False)):
        if not value: continue
        layer, _ = render_text_layer(value, font_size=size, color=(255, 255, 255), opacity=255, max_width=int(img.width * 0.94))
        shadow = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        shadow.paste(Image.new("RGBA", layer.size, (0, 0, 0, 220)), (0, 0), layer.getchannel("A"))
        x = (img.width - layer.width) // 2
        y = max(8, img.height // 30) if at_top else img.height - layer.height - max(8, img.height // 30)
        for dx, dy in ((2, 2), (-2, 2), (2, -2), (-2, -2)):
            out.alpha_composite(shadow, (x + dx, y + dy))
        out.alpha_composite(layer, (x, y))
    return _save(ctx, out, f"{_stem(ctx)}-meme.png", msg="متن روی عکس نشست 😄")

# --- icons / placeholder / mockup / social --------------------------------
def image_favicon_icons(ctx, params):
    mode = enum_param(params, "mode", ["favicon", "app"], default="favicon")
    img = _rgba(ctx)
    side = min(img.size); square = ImageOps.fit(img, (side, side))
    if mode == "favicon":
        tmp = ctx.new_temp(".ico")
        square.save(tmp, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
        out = ctx.publish(tmp, "favicon.ico", "image/x-icon", "image")
        return ToolOutcome(outputs=[out], details={"sizes": [16, 32, 48, 64, 128, 256]}, message_fa="فاوآیکون ساخته شد 🌐")
    sizes = [48, 72, 96, 144, 192, 512, 1024]
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for s in sizes:
            b = io.BytesIO(); square.resize((s, s), Image.LANCZOS).save(b, format="PNG")
            z.writestr(f"icon-{s}x{s}.png", b.getvalue())
    out = ctx.write_bytes("app-icons.zip", buf.getvalue(), "application/zip", "archive")
    return ToolOutcome(outputs=[out], details={"sizes": sizes}, message_fa="آیکون‌های اپ ساخته شدن 📱")

def image_placeholder(ctx, params):
    w = int_param(params, "width", 800, minimum=16, maximum=4000)
    h = int_param(params, "height", 600, minimum=16, maximum=4000)
    label = str_param(params, "text", f"{w}×{h}") or f"{w}×{h}"
    bg = parse_color(params, "color", "#0B4F5C")
    img = Image.new("RGB", (w, h), bg)
    layer, _ = render_text_layer(label, font_size=max(18, min(w, h) // 8), color=(247, 240, 223), opacity=255, max_width=int(w * 0.9))
    img.paste(layer, ((w - layer.width) // 2, (h - layer.height) // 2), layer)
    return _save(ctx, img, f"placeholder-{w}x{h}.png", msg="عکس جای‌نگهدار ساخته شد 🖼", details={"width": w, "height": h})

def image_mockup(ctx, params):
    kind = enum_param(params, "kind", ["browser", "phone"], default="browser")
    img = _rgb(ctx)
    if kind == "browser":
        bar = max(36, img.height // 14)
        out = Image.new("RGB", (img.width, img.height + bar), (240, 240, 240)); d = ImageDraw.Draw(out)
        for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
            r = bar // 5; cx = bar // 2 + i * (r * 2 + 8)
            d.ellipse([cx - r, bar // 2 - r, cx + r, bar // 2 + r], fill=c)
        d.rounded_rectangle([bar * 2, bar // 4, img.width - bar // 2, bar * 3 // 4], bar // 4, fill=(255, 255, 255))
        out.paste(img, (0, bar))
    else:
        pad = max(14, img.width // 28); radius = pad * 2
        out = Image.new("RGBA", (img.width + 2 * pad, img.height + 2 * pad), (20, 20, 22, 255))
        mask = Image.new("L", out.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, out.width - 1, out.height - 1], radius, fill=255)
        out.putalpha(mask); out.paste(img.convert("RGBA"), (pad, pad))
    return _save(ctx, out, f"{_stem(ctx)}-{kind}-mockup.png", msg="موکاپ ساخته شد 📱", details={"kind": kind})

SOCIAL_PRESETS = {
    "instagram_post": (1080, 1080), "instagram_story": (1080, 1920),
    "x_post": (1600, 900), "x_header": (1500, 500), "linkedin_post": (1200, 627),
    "linkedin_banner": (1584, 396), "youtube_thumb": (1280, 720),
    "youtube_banner": (2560, 1440), "og": (1200, 630), "profile": (800, 800),
}
def social_resize(ctx, params):
    preset = enum_param(params, "preset", list(SOCIAL_PRESETS), default="instagram_post")
    w, h = SOCIAL_PRESETS[preset]
    out = ImageOps.fit(_rgb(ctx), (w, h))
    if preset == "profile":
        rgba = out.convert("RGBA"); mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, w - 1, h - 1], fill=255); rgba.putalpha(mask); out = rgba
        return _save(ctx, out, f"{_stem(ctx)}-{preset}.png", msg="سایز شبکه اجتماعی آماده شد 📐", details={"preset": preset, "width": w, "height": h})
    return _save(ctx, out, f"{_stem(ctx)}-{preset}.jpg", fmt="JPEG", msg="سایز شبکه اجتماعی آماده شد 📐",
                 details={"preset": preset, "width": w, "height": h})

# --- SVG -------------------------------------------------------------------
_FORBIDDEN = re.compile(r"<\s*(script|foreignObject|iframe|image|use|animate|set)\b|on\w+\s*=|href\s*=\s*[\"'](?!#)|url\(\s*(?!#)|<!ENTITY|<!DOCTYPE[^>]*\[", re.I)
def _svg_text(ctx):
    if not ctx.input_paths: raise WorkerError(INVALID_INPUT, "فایل SVG رو بفرست رفیق.")
    raw = ctx.input_paths[0].read_bytes()
    if len(raw) > 5 * 1024 * 1024: raise WorkerError(INVALID_INPUT, "فایل SVG خیلی بزرگه.")
    try: text = raw.decode("utf-8")
    except UnicodeDecodeError as exc: raise WorkerError(UNSUPPORTED_FORMAT, "فایل SVG خوانا نیست.") from exc
    if "<svg" not in text.lower(): raise WorkerError(UNSUPPORTED_FORMAT, "این فایل SVG نیست رفیق.")
    if _FORBIDDEN.search(text):
        raise WorkerError(INVALID_INPUT, "این SVG بخش ناامن داره (اسکریپت یا ارجاع خارجی) و پردازشش نمی‌کنم.")
    return text

def _svg_root(text):
    import xml.etree.ElementTree as ET
    try: return ET.fromstring(text)
    except ET.ParseError as exc: raise WorkerError(INVALID_INPUT, "ساختار SVG خرابه.") from exc

def _local(tag): return tag.rsplit("}", 1)[-1]
def _num(v, default=0.0):
    m = re.match(r"\s*(-?[\d.]+)", str(v or "")); return float(m.group(1)) if m else default
def _color(v, default=(0, 0, 0)):
    if not v or v == "none": return None
    try:
        from PIL import ImageColor
        c = ImageColor.getrgb(v.strip()); return c[:3]
    except Exception: return default

def design_svg(ctx, params):
    mode = enum_param(params, "mode", ["png", "optimize", "inspect"], default="png")
    text = _svg_text(ctx); root = _svg_root(text)
    vb = [float(x) for x in re.split(r"[\s,]+", root.get("viewBox", "").strip()) if x] if root.get("viewBox") else []
    width = _num(root.get("width"), vb[2] if len(vb) == 4 else 512)
    height = _num(root.get("height"), vb[3] if len(vb) == 4 else 512)
    shapes = [e for e in root.iter() if _local(e.tag) in ("rect","circle","ellipse","line","polyline","polygon","path","text")]
    if mode == "inspect":
        colors = sorted({e.get("fill") for e in root.iter() if e.get("fill")})
        report = (f"بررسی SVG 🔍\nابعاد: {width:g}×{height:g}\nشکل‌ها: {len(shapes)}\n"
                  f"رنگ‌ها: {', '.join(colors) or '—'}\nحجم: {len(text.encode())} بایت")
        out = ctx.write_text(f"{_stem(ctx)}-svg-report.txt", report, "text/plain", "text")
        return ToolOutcome(outputs=[out], details={"width": width, "height": height, "shapes": len(shapes)}, message_fa=report)
    if mode == "optimize":
        opt = re.sub(r"<!--.*?-->", "", text, flags=re.S)
        opt = re.sub(r"<metadata.*?</metadata>", "", opt, flags=re.S | re.I)
        opt = re.sub(r"\s+(?:sodipodi|inkscape|sketch):[\w-]+=\"[^\"]*\"", "", opt)
        opt = re.sub(r">\s+<", "><", opt).strip()
        out = ctx.write_text(f"{_stem(ctx)}-optimized.svg", opt, "image/svg+xml", "image")
        return ToolOutcome(outputs=[out], details={"before": len(text.encode()), "after": len(opt.encode())},
                           message_fa=f"SVG بهینه شد 🪶\n{len(text.encode())} → {len(opt.encode())} بایت")
    scale_to = int_param(params, "width", 1024, minimum=16, maximum=4096)
    scale = scale_to / max(width, 1); out_h = max(1, round(height * scale))
    ox, oy = (vb[0], vb[1]) if len(vb) == 4 else (0.0, 0.0)
    img = Image.new("RGBA", (scale_to, out_h), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    def P(x, y): return ((x - ox) * scale, (y - oy) * scale)
    for e in shapes:
        tag = _local(e.tag); fill = _color(e.get("fill", "#000000")); stroke = _color(e.get("stroke"))
        sw = max(1, round(_num(e.get("stroke-width"), 1) * scale))
        if tag == "rect":
            x, y = P(_num(e.get("x")), _num(e.get("y")))
            x2, y2 = P(_num(e.get("x")) + _num(e.get("width")), _num(e.get("y")) + _num(e.get("height")))
            rx = _num(e.get("rx")) * scale
            if rx: d.rounded_rectangle([x, y, x2, y2], rx, fill=fill + (255,) if fill else None, outline=stroke + (255,) if stroke else None, width=sw)
            else: d.rectangle([x, y, x2, y2], fill=fill + (255,) if fill else None, outline=stroke + (255,) if stroke else None, width=sw)
        elif tag in ("circle", "ellipse"):
            cx, cy = _num(e.get("cx")), _num(e.get("cy"))
            rx = _num(e.get("r") or e.get("rx")); ry = _num(e.get("r") or e.get("ry"))
            d.ellipse([*P(cx - rx, cy - ry), *P(cx + rx, cy + ry)], fill=fill + (255,) if fill else None, outline=stroke + (255,) if stroke else None, width=sw)
        elif tag == "line":
            d.line([*P(_num(e.get("x1")), _num(e.get("y1"))), *P(_num(e.get("x2")), _num(e.get("y2")))], fill=(stroke or fill or (0,0,0)) + (255,), width=sw)
        elif tag in ("polyline", "polygon"):
            nums = [float(n) for n in re.findall(r"-?[\d.]+", e.get("points", ""))]
            pts = [P(nums[i], nums[i + 1]) for i in range(0, len(nums) - 1, 2)]
            if len(pts) >= 2:
                if tag == "polygon" and fill: d.polygon(pts, fill=fill + (255,))
                d.line(pts + ([pts[0]] if tag == "polygon" else []), fill=(stroke or fill or (0,0,0)) + (255,), width=sw)
        elif tag == "path":
            pts, cur, start = [], (0.0, 0.0), (0.0, 0.0)
            tokens = re.findall(r"[MLHVCSQTAZmlhvcsqtaz]|-?[\d.]+(?:e-?\d+)?", e.get("d", ""))
            i, cmd = 0, ""
            def take(n):
                nonlocal i; vals = [float(tokens[i + k]) for k in range(n)]; i += n; return vals
            while i < len(tokens):
                if re.match(r"[A-Za-z]", tokens[i]): cmd = tokens[i]; i += 1
                if cmd in "Zz": pts.append(P(*start)); cmd = ""; continue
                rel = cmd.islower(); c = cmd.upper()
                if c in "MLT":
                    x, y = take(2); cur = (cur[0] + x, cur[1] + y) if rel else (x, y)
                    if c == "M": start = cur; cmd = "l" if rel else "L"
                    pts.append(P(*cur))
                elif c == "H":
                    (x,) = take(1); cur = (cur[0] + x if rel else x, cur[1]); pts.append(P(*cur))
                elif c == "V":
                    (y,) = take(1); cur = (cur[0], cur[1] + y if rel else y); pts.append(P(*cur))
                elif c == "C":
                    x1, y1, x2, y2, x, y = take(6)
                    if rel: x1, y1, x2, y2, x, y = cur[0]+x1, cur[1]+y1, cur[0]+x2, cur[1]+y2, cur[0]+x, cur[1]+y
                    for t in np.linspace(0, 1, 24)[1:]:
                        mt = 1 - t
                        pts.append(P(mt**3*cur[0] + 3*mt*mt*t*x1 + 3*mt*t*t*x2 + t**3*x,
                                     mt**3*cur[1] + 3*mt*mt*t*y1 + 3*mt*t*t*y2 + t**3*y))
                    cur = (x, y)
                elif c in "SQ":
                    vals = take(4 if c == "Q" else 4)
                    x, y = vals[-2], vals[-1]
                    cur = (cur[0] + x, cur[1] + y) if rel else (x, y); pts.append(P(*cur))
                elif c == "A":
                    vals = take(7); x, y = vals[-2], vals[-1]
                    cur = (cur[0] + x, cur[1] + y) if rel else (x, y); pts.append(P(*cur))
                else: break
            if len(pts) >= 2:
                if fill: d.polygon(pts, fill=fill + (255,))
                if stroke: d.line(pts, fill=stroke + (255,), width=sw)
        elif tag == "text" and (e.text or "").strip():
            layer, _ = render_text_layer(e.text.strip(), font_size=max(10, _num(e.get("font-size"), 16) * scale),
                                         color=fill or (0, 0, 0), opacity=255)
            img.alpha_composite(layer, (round(P(_num(e.get("x")), _num(e.get("y")))[0]), round(P(_num(e.get("x")), _num(e.get("y")))[1])))
    return _save(ctx, img, f"{_stem(ctx)}.png", msg="SVG به PNG تبدیل شد 🎨", details={"width": scale_to, "height": out_h, "shapes": len(shapes)})
