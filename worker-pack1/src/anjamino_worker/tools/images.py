"""Image tools implemented with Pillow."""

from __future__ import annotations

import math
import os
import re
import warnings
from functools import lru_cache
from pathlib import Path
from typing import Any

from PIL import Image, ImageColor, ImageDraw, ImageFont, ImageOps, UnidentifiedImageError, features

from ..contracts import JobContext, ToolOutcome
from ..errors import (
    INVALID_INPUT,
    LIMIT_EXCEEDED,
    NO_IMPROVEMENT,
    PROCESSING_FAILED,
    UNSUPPORTED_FORMAT,
    WorkerError,
)
from ..safety import (
    bool_param,
    enum_param,
    int_param,
    number_param,
    str_param,
)

_EXT_BY_FORMAT: dict[str, str] = {
    "JPEG": "jpg",
    "PNG": "png",
    "WEBP": "webp",
    "GIF": "gif",
    "BMP": "bmp",
    "TIFF": "tiff",
}
_MIME_BY_FORMAT: dict[str, str] = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
    "GIF": "image/gif",
    "BMP": "image/bmp",
    "TIFF": "image/tiff",
}
_SUPPORTED_KEEP_FORMATS = {"JPEG", "PNG", "WEBP"}
_WATERMARK_POSITIONS = (
    "top-left",
    "top-center",
    "top-right",
    "center",
    "bottom-left",
    "bottom-center",
    "bottom-right",
)
_FONT_EXTENSIONS = {".ttf", ".otf", ".ttc"}
_FONT_NAME_HINTS = (
    "vazir",
    "noto",
    "dejavu",
    "liberation",
    "freesans",
    "freeserif",
    "tahoma",
    "arial",
    "naskh",
    "arabic",
    "sans",
)
_KNOWN_FONT_CANDIDATES = (
    "/usr/share/fonts/truetype/vazirmatn/Vazirmatn-Regular.ttf",
    "/usr/share/fonts/truetype/vazir/Vazirmatn-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/TTF/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
    "/Library/Fonts/Arial.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "C:/Windows/Fonts/tahoma.ttf",
    "C:/Windows/Fonts/Vazirmatn-Regular.ttf",
)
_RTL_RE = re.compile(r"[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]")


# ---------------------------------------------------------------------------
# Parameter helpers
# ---------------------------------------------------------------------------


def parse_color(params: dict[str, Any], key: str, default: str) -> tuple[int, int, int]:
    """Parse a Pillow color parameter into an RGB tuple."""
    value = str_param(params, key, default)
    assert value is not None
    try:
        rgb = ImageColor.getrgb(value.strip())
    except (ValueError, AttributeError) as exc:
        raise WorkerError(
            INVALID_INPUT,
            f"رنگ پارامتر «{key}» معتبر نیست.",
            {"param": key, "value": value},
        ) from exc
    if not isinstance(rgb, tuple) or len(rgb) < 3:
        raise WorkerError(INVALID_INPUT, f"رنگ پارامتر «{key}» معتبر نیست.", {"param": key})
    return int(rgb[0]), int(rgb[1]), int(rgb[2])


def rgb_to_hex(rgb: tuple[int, int, int]) -> str:
    """Return a lowercase ``#rrggbb`` string."""
    return "#{:02x}{:02x}{:02x}".format(*rgb)


def _input_index(ctx: JobContext, index: int) -> Path:
    if index >= len(ctx.input_paths):
        raise WorkerError(INVALID_INPUT, "فایل ورودی مورد نیاز پیدا نشد.")
    return ctx.input_paths[index]


# ---------------------------------------------------------------------------
# Image loading, preparation, and saving
# ---------------------------------------------------------------------------


def _open_image(ctx: JobContext, index: int = 0) -> Image.Image:
    """Open an image header, validate dimensions against limits, and return it."""
    path = _input_index(ctx, index)
    ctx.check_deadline()
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            image = Image.open(path)
            image.seek(0)
            width, height = image.size
    except Image.DecompressionBombError as exc:
        raise WorkerError(
            LIMIT_EXCEEDED,
            "تعداد پیکسل‌های تصویر از حد مجاز بیشتر است.",
            {"max_pixels": ctx.limits.max_pixels},
        ) from exc
    except UnidentifiedImageError as exc:
        raise WorkerError(
            UNSUPPORTED_FORMAT,
            "فایل ورودی تصویر پشتیبانی‌شده نیست.",
            {"path": path.name},
        ) from exc
    except (OSError, ValueError) as exc:
        raise WorkerError(INVALID_INPUT, "فایل تصویر خراب یا ناخوانا است.", {"path": path.name}) from exc

    if width <= 0 or height <= 0:
        image.close()
        raise WorkerError(INVALID_INPUT, "ابعاد تصویر معتبر نیست.", {"path": path.name})
    if width * height > ctx.limits.max_pixels:
        image.close()
        raise WorkerError(
            LIMIT_EXCEEDED,
            "تعداد پیکسل‌های تصویر از حد مجاز بیشتر است.",
            {"max_pixels": ctx.limits.max_pixels, "pixels": width * height},
        )
    return image


def _load_image(ctx: JobContext, index: int = 0) -> Image.Image:
    """Fully decode the first frame of an image after validating its header."""
    image = _open_image(ctx, index)
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            image.load()
    except Image.DecompressionBombError as exc:
        image.close()
        raise WorkerError(
            LIMIT_EXCEEDED,
            "تعداد پیکسل‌های تصویر از حد مجاز بیشتر است.",
            {"max_pixels": ctx.limits.max_pixels},
        ) from exc
    except (OSError, ValueError, SyntaxError) as exc:
        image.close()
        raise WorkerError(
            INVALID_INPUT,
            "فایل تصویر خراب یا ناقص است.",
            {"path": _input_index(ctx, index).name},
        ) from exc
    return image


def _has_alpha(image: Image.Image) -> bool:
    return image.mode in ("RGBA", "LA", "PA", "RGBa", "La") or "transparency" in image.info


def _fresh_visual(image: Image.Image, *, keep_icc: bool = False) -> Image.Image:
    """Apply EXIF orientation to the first frame and drop metadata."""
    icc = image.info.get("icc_profile") if keep_icc else None
    try:
        visual = ImageOps.exif_transpose(image)
    except Exception:
        visual = image.copy()
    if visual is image:
        visual = image.copy()
    transparency = None
    if visual.mode == "P" and "transparency" in visual.info:
        transparency = visual.info["transparency"]
    visual.info = {}
    if transparency is not None:
        visual.info["transparency"] = transparency
    if keep_icc and icc:
        visual.info["icc_profile"] = icc
    return visual


def _flatten_on_white(image: Image.Image) -> Image.Image:
    """Composite transparency onto white and return RGB."""
    if image.mode == "RGB":
        return image
    if _has_alpha(image):
        rgba = image.convert("RGBA")
        background = Image.new("RGB", rgba.size, (255, 255, 255))
        background.paste(rgba, mask=rgba.getchannel("A"))
        return background
    if image.mode == "L":
        return image.copy()
    if image.mode == "CMYK":
        return image.convert("RGB")
    return image.convert("RGB")


def _to_gif_image(image: Image.Image) -> Image.Image:
    """Convert an image to a GIF-compatible P image, keeping binary transparency."""
    if image.mode == "P":
        return image
    has_transparency = _has_alpha(image)
    if has_transparency:
        rgba = image.convert("RGBA")
        alpha = rgba.getchannel("A")
        if alpha.getextrema()[0] < 255:
            palette_image = rgba.convert("RGB").quantize(colors=255, method=Image.Quantize.MEDIANCUT)
            mask = alpha.point(lambda value: 255 if value < 128 else 0)
            palette_image.paste(255, mask)
            palette_image.info["transparency"] = 255
            return palette_image
    return image.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT)


def _prepare_for_format(image: Image.Image, fmt: str) -> Image.Image:
    """Return an image mode suitable for the target format."""
    fmt = fmt.upper()
    if fmt == "JPEG":
        if image.mode in ("RGB", "L"):
            return image
        return _flatten_on_white(image)
    if fmt in ("BMP",):
        return _flatten_on_white(image)
    if fmt == "WEBP":
        if image.mode in ("RGB", "RGBA"):
            return image
        return image.convert("RGBA" if _has_alpha(image) else "RGB")
    if fmt == "GIF":
        return _to_gif_image(image)
    if fmt == "TIFF":
        if image.mode in ("RGB", "RGBA", "L", "LA", "CMYK"):
            return image
        return image.convert("RGBA" if _has_alpha(image) else "RGB")
    if fmt == "PNG":
        if image.mode in ("1", "L", "LA", "P", "RGB", "RGBA", "I", "I;16"):
            return image
        return image.convert("RGBA" if _has_alpha(image) else "RGB")
    return image


def _save_image(
    image: Image.Image,
    path: Path,
    fmt: str,
    quality: int = 90,
    *,
    icc_profile: bytes | None = None,
    png_compress_level: int | None = None,
) -> None:
    """Save an image with format-specific, metadata-safe options."""
    fmt = fmt.upper()
    prepared = _prepare_for_format(image, fmt)
    transparency = prepared.info.get("transparency") if prepared.mode == "P" else None
    # Never carry EXIF/XMP/IPTC/comments unless explicitly requested by caller.
    prepared.info = {}
    if transparency is not None:
        prepared.info["transparency"] = transparency

    kwargs: dict[str, Any] = {}
    if icc_profile:
        kwargs["icc_profile"] = icc_profile

    if fmt == "JPEG":
        prepared.save(
            path,
            format="JPEG",
            quality=int(quality),
            optimize=True,
            progressive=True,
            **kwargs,
        )
    elif fmt == "PNG":
        level = png_compress_level
        if level is None:
            level = int(round((100 - max(1, min(100, quality))) * 9 / 99))
        kwargs["compress_level"] = max(0, min(9, int(level)))
        prepared.save(path, format="PNG", **kwargs)
    elif fmt == "WEBP":
        prepared.save(path, format="WEBP", quality=int(quality), method=6, **kwargs)
    elif fmt == "GIF":
        prepared.save(path, format="GIF", optimize=True, **kwargs)
    elif fmt == "BMP":
        prepared.save(path, format="BMP", **kwargs)
    elif fmt == "TIFF":
        kwargs["compression"] = "tiff_deflate"
        prepared.save(path, format="TIFF", **kwargs)
    else:
        raise WorkerError(UNSUPPORTED_FORMAT, "فرمت خروجی تصویر پشتیبانی نمی‌شود.", {"format": fmt})


def _fit_box(width: int, height: int, max_width: int | None, max_height: int | None) -> tuple[int, int]:
    """Scale down to fit optional bounds without upscaling."""
    scale = 1.0
    if max_width is not None:
        scale = min(scale, max_width / width)
    if max_height is not None:
        scale = min(scale, max_height / height)
    new_width = max(1, int(round(width * scale)))
    new_height = max(1, int(round(height * scale)))
    if max_width is not None:
        new_width = min(new_width, max_width)
    if max_height is not None:
        new_height = min(new_height, max_height)
    return new_width, new_height


# ---------------------------------------------------------------------------
# image.inspect
# ---------------------------------------------------------------------------


def image_inspect(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Return image dimensions, format, mode, size, EXIF, and animation info."""
    ctx.check_deadline()
    path = _input_index(ctx, 0)
    image = _open_image(ctx)
    try:
        fmt = (image.format or "UNKNOWN").upper()
        width, height = image.size
        has_exif = False
        orientation = 1
        try:
            has_exif = "exif" in image.info or len(image.getexif()) > 0
            orientation = int(image.getexif().get(274, 1))
        except Exception:
            has_exif = "exif" in image.info
        try:
            frames = int(getattr(image, "n_frames", 1))
        except Exception:
            frames = 1
        details: dict[str, Any] = {
            "file_name": path.name,
            "width": width,
            "height": height,
            "format": fmt,
            "mode": image.mode,
            "size_bytes": path.stat().st_size,
            "has_exif": bool(has_exif),
            "exif_orientation": orientation,
            "is_animated": frames > 1 or bool(getattr(image, "is_animated", False)),
            "frames": frames,
            "has_icc_profile": "icc_profile" in image.info,
            "info_keys": sorted(str(key) for key in image.info.keys()),
        }
    finally:
        image.close()
    output = ctx.write_json(f"{path.stem}-info.json", details)
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# image.compress
# ---------------------------------------------------------------------------


def image_compress(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Compress an image, optionally to a target byte size, without growing it."""
    path = _input_index(ctx, 0)
    input_size = path.stat().st_size
    quality = int_param(params, "quality", 80, minimum=1, maximum=100)
    assert quality is not None
    requested_format = enum_param(params, "format", ("jpeg", "webp", "png", "keep"), "keep")
    assert requested_format is not None
    max_width = int_param(params, "max_width", None, minimum=1, maximum=100_000)
    max_height = int_param(params, "max_height", None, minimum=1, maximum=100_000)
    target_bytes = int_param(params, "target_bytes", None, minimum=1)

    image = _load_image(ctx)
    original_format = (image.format or "UNKNOWN").upper()
    original_size = image.size
    base = _fresh_visual(image)
    image.close()

    if requested_format == "keep":
        if original_format not in _SUPPORTED_KEEP_FORMATS:
            raise WorkerError(
                UNSUPPORTED_FORMAT,
                "فشرده‌سازی با حفظ فرمت فقط برای JPEG، PNG و WebP پشتیبانی می‌شود.",
                {"format": original_format},
            )
        output_format = original_format
    else:
        output_format = requested_format.upper()

    work = base
    if max_width is not None or max_height is not None:
        new_width, new_height = _fit_box(base.width, base.height, max_width, max_height)
        if (new_width, new_height) != base.size:
            work = base.resize((new_width, new_height), Image.Resampling.LANCZOS)
    resized = work.size != original_size
    extension = _EXT_BY_FORMAT[output_format]

    candidates: dict[int, Path] = {}

    def candidate(candidate_quality: int) -> Path:
        if candidate_quality not in candidates:
            ctx.check_deadline()
            tmp = ctx.new_temp(f".{extension}")
            try:
                _save_image(work, tmp, output_format, candidate_quality)
            except Exception:
                ctx.discard_temp(tmp)
                raise
            candidates[candidate_quality] = tmp
        return candidates[candidate_quality]

    chosen_quality = quality
    target_met: bool | None = None
    try:
        top_path = candidate(quality)
        if target_bytes is None:
            chosen_path = top_path
        else:
            if top_path.stat().st_size <= target_bytes:
                chosen_path = top_path
                target_met = True
            else:
                low_path = candidate(1)
                if low_path.stat().st_size > target_bytes:
                    chosen_quality = 1
                    chosen_path = low_path
                    target_met = False
                else:
                    low, high = 1, quality - 1
                    best_quality = 1
                    while low <= high:
                        ctx.check_deadline()
                        middle = (low + high) // 2
                        if candidate(middle).stat().st_size <= target_bytes:
                            best_quality = middle
                            low = middle + 1
                        else:
                            high = middle - 1
                    chosen_quality = best_quality
                    chosen_path = candidates[best_quality]
                    target_met = True
        chosen_size = chosen_path.stat().st_size
        if chosen_size >= input_size:
            raise WorkerError(
                NO_IMPROVEMENT,
                "فایل خروجی کوچک‌تر از ورودی نیست؛ بنابراین فایل جدیدی ساخته نشد.",
                {
                    "input_bytes": input_size,
                    "output_bytes": chosen_size,
                    "format": output_format.lower(),
                    "quality": chosen_quality,
                },
            )
        for candidate_quality, tmp_path in list(candidates.items()):
            if candidate_quality != chosen_quality:
                ctx.discard_temp(tmp_path)
        output = ctx.publish(
            chosen_path,
            f"{path.stem}-compressed.{extension}",
            _MIME_BY_FORMAT[output_format],
            "image",
        )
    except Exception:
        for tmp_path in candidates.values():
            ctx.discard_temp(tmp_path)
        raise

    details = {
        "format": output_format.lower(),
        "quality": chosen_quality,
        "attempted_qualities": sorted(candidates.keys()),
        "original_width": original_size[0],
        "original_height": original_size[1],
        "output_width": work.width,
        "output_height": work.height,
        "resized": resized,
        "target_bytes": target_bytes,
        "target_met": target_met,
        "output_bytes": output.size_bytes,
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# image.convert
# ---------------------------------------------------------------------------


def image_convert(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Convert an image to another supported format."""
    path = _input_index(ctx, 0)
    target = enum_param(
        params,
        "format",
        ("jpeg", "png", "webp", "bmp", "tiff", "gif"),
        required=True,
    )
    assert target is not None
    quality = int_param(params, "quality", 90, minimum=1, maximum=100)
    assert quality is not None

    image = _load_image(ctx)
    original_format = (image.format or "UNKNOWN").upper()
    original_mode = image.mode
    alpha_flattened = target == "jpeg" and _has_alpha(image)
    visual = _fresh_visual(image)
    image.close()

    output_format = target.upper()
    extension = _EXT_BY_FORMAT[output_format]
    tmp = ctx.new_temp(f".{extension}")
    try:
        _save_image(visual, tmp, output_format, quality)
        with Image.open(tmp) as check:
            output_mode = check.mode
        output = ctx.publish(
            tmp,
            f"{path.stem}-converted.{extension}",
            _MIME_BY_FORMAT[output_format],
            "image",
        )
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "from_format": original_format.lower(),
        "to_format": target,
        "from_mode": original_mode,
        "to_mode": output_mode,
        "quality": quality,
        "alpha_flattened_on_white": alpha_flattened,
        "width": visual.width,
        "height": visual.height,
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# image.resize
# ---------------------------------------------------------------------------


def image_resize(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Resize by width, height, or percentage with optional aspect preservation."""
    path = _input_index(ctx, 0)
    width = int_param(params, "width", None, minimum=1, maximum=100_000)
    height = int_param(params, "height", None, minimum=1, maximum=100_000)
    percent = number_param(params, "percent", None, minimum=0.01, maximum=10_000)
    keep_aspect = bool_param(params, "keep_aspect", True)
    allow_upscale = bool_param(params, "allow_upscale", False)

    if percent is not None and (width is not None or height is not None):
        raise WorkerError(
            INVALID_INPUT,
            "پارامتر «percent» را نمی‌توان هم‌زمان با width یا height استفاده کرد.",
            {"param": "percent"},
        )
    if percent is None and width is None and height is None:
        raise WorkerError(
            INVALID_INPUT,
            "برای تغییر اندازه، یکی از پارامترهای width، height یا percent لازم است.",
            {"param": "width"},
        )
    if percent is None and not keep_aspect and (width is None or height is None):
        raise WorkerError(
            INVALID_INPUT,
            "برای تغییر اندازه بدون حفظ نسبت تصویر، width و height هر دو لازم است.",
            {"param": "width"},
        )

    image = _load_image(ctx)
    original_size = image.size
    original_format = (image.format or "UNKNOWN").upper()
    visual = _fresh_visual(image)
    image.close()
    original_width, original_height = visual.size

    if percent is not None:
        scale = percent / 100.0
        if not allow_upscale:
            scale = min(scale, 1.0)
        new_width = max(1, int(round(original_width * scale)))
        new_height = max(1, int(round(original_height * scale)))
    elif keep_aspect:
        if width is not None and height is not None:
            scale = min(width / original_width, height / original_height)
        elif width is not None:
            scale = width / original_width
        else:
            assert height is not None
            scale = height / original_height
        if not allow_upscale:
            scale = min(scale, 1.0)
        new_width = max(1, int(round(original_width * scale)))
        new_height = max(1, int(round(original_height * scale)))
        if width is not None:
            new_width = min(new_width, width)
        if height is not None:
            new_height = min(new_height, height)
    else:
        assert width is not None and height is not None
        scale_x = width / original_width
        scale_y = height / original_height
        if not allow_upscale:
            scale_x = min(scale_x, 1.0)
            scale_y = min(scale_y, 1.0)
        new_width = max(1, int(round(original_width * scale_x)))
        new_height = max(1, int(round(original_height * scale_y)))

    if (new_width, new_height) == visual.size:
        raise WorkerError(
            NO_IMPROVEMENT,
            "اندازه درخواستی تغییری در ابعاد تصویر ایجاد نمی‌کند.",
            {
                "original_width": original_width,
                "original_height": original_height,
                "requested_width": new_width,
                "requested_height": new_height,
                "allow_upscale": allow_upscale,
            },
        )

    output_format = original_format if original_format in _SUPPORTED_KEEP_FORMATS else "PNG"
    extension = _EXT_BY_FORMAT[output_format]
    resized_image = visual.resize((new_width, new_height), Image.Resampling.LANCZOS)
    tmp = ctx.new_temp(f".{extension}")
    try:
        _save_image(resized_image, tmp, output_format, 90)
        output = ctx.publish(
            tmp,
            f"{path.stem}-{new_width}x{new_height}.{extension}",
            _MIME_BY_FORMAT[output_format],
            "image",
        )
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "original_width": original_width,
        "original_height": original_height,
        "output_width": new_width,
        "output_height": new_height,
        "percent": percent,
        "keep_aspect": keep_aspect,
        "allow_upscale": allow_upscale,
        "from_format": original_format.lower(),
        "output_format": output_format.lower(),
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# image.transform
# ---------------------------------------------------------------------------


def _invert_image(image: Image.Image) -> Image.Image:
    """Invert RGB/L channels while preserving alpha when present."""
    if image.mode in ("RGB", "RGBA"):
        bands = list(image.split())
        for index in range(3):
            bands[index] = ImageOps.invert(bands[index])
        return Image.merge(image.mode, bands)
    if image.mode == "L":
        return ImageOps.invert(image)
    if image.mode == "LA":
        lightness, alpha = image.split()
        return Image.merge("LA", (ImageOps.invert(lightness), alpha))
    rgba = image.convert("RGBA")
    bands = list(rgba.split())
    for index in range(3):
        bands[index] = ImageOps.invert(bands[index])
    return Image.merge("RGBA", bands)


def image_transform(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Apply EXIF transpose, rotate, flips, grayscale, and invert in that order."""
    path = _input_index(ctx, 0)
    rotate_degrees = number_param(params, "rotate_degrees", 0.0, minimum=-3600, maximum=3600)
    assert rotate_degrees is not None
    flip_horizontal = bool_param(params, "flip_horizontal", False)
    flip_vertical = bool_param(params, "flip_vertical", False)
    grayscale = bool_param(params, "grayscale", False)
    invert = bool_param(params, "invert", False)

    effective_rotation = rotate_degrees % 360.0
    if effective_rotation == 0 and not (flip_horizontal or flip_vertical or grayscale or invert):
        raise WorkerError(
            NO_IMPROVEMENT,
            "هیچ تغییری برای اعمال روی تصویر درخواست نشده است.",
            {"rotate_degrees": rotate_degrees},
        )

    image = _load_image(ctx)
    original_format = (image.format or "UNKNOWN").upper()
    visual = _fresh_visual(image)
    image.close()
    original_size = visual.size
    applied: list[str] = ["exif_transpose"]

    if effective_rotation != 0:
        if _has_alpha(visual) and visual.mode == "P":
            visual = visual.convert("RGBA")
        fill = (0, 0, 0, 0) if _has_alpha(visual) else 0
        visual = visual.rotate(effective_rotation, resample=Image.Resampling.BICUBIC, expand=True, fillcolor=fill)
        applied.append("rotate")
    if flip_horizontal:
        visual = ImageOps.mirror(visual)
        applied.append("flip_horizontal")
    if flip_vertical:
        visual = ImageOps.flip(visual)
        applied.append("flip_vertical")
    if grayscale:
        if _has_alpha(visual):
            visual = visual.convert("LA")
        else:
            visual = visual.convert("L")
        applied.append("grayscale")
    if invert:
        visual = _invert_image(visual)
        applied.append("invert")

    output_format = original_format if original_format in _SUPPORTED_KEEP_FORMATS else "PNG"
    extension = _EXT_BY_FORMAT[output_format]
    tmp = ctx.new_temp(f".{extension}")
    try:
        _save_image(visual, tmp, output_format, 92)
        output = ctx.publish(
            tmp,
            f"{path.stem}-transformed.{extension}",
            _MIME_BY_FORMAT[output_format],
            "image",
        )
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "order": ["exif_transpose", "rotate_ccw", "flip_horizontal", "flip_vertical", "grayscale", "invert"],
        "applied": applied,
        "rotate_degrees_ccw": effective_rotation,
        "flip_horizontal": flip_horizontal,
        "flip_vertical": flip_vertical,
        "grayscale": grayscale,
        "invert": invert,
        "original_width": original_size[0],
        "original_height": original_size[1],
        "output_width": visual.width,
        "output_height": visual.height,
        "output_format": output_format.lower(),
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# image.strip_metadata
# ---------------------------------------------------------------------------


def _metadata_summary(image: Image.Image) -> tuple[list[str], list[str]]:
    """Return (unique metadata categories, raw info keys) removable from an image."""
    categories: set[str] = set()
    keys: list[str] = []
    keep_keys = {
        "icc_profile",
        "transparency",
        "dpi",
        "jfif",
        "jfif_version",
        "jfif_unit",
        "jfif_density",
        "gamma",
        "aspect",
        "loop",
        "duration",
        "background",
        "version",
        "interlace",
        "progressive",
        "progression",
        "compression",
    }
    try:
        if "exif" in image.info or len(image.getexif()) > 0:
            categories.add("exif")
            keys.append("exif")
    except Exception:
        if "exif" in image.info:
            categories.add("exif")
            keys.append("exif")
    for key in image.info.keys():
        if key in keep_keys:
            continue
        lowered = key.lower()
        if lowered == "exif":
            continue
        keys.append(str(key))
        if "xmp" in lowered:
            categories.add("xmp")
        elif "photoshop" in lowered or "iptc" in lowered:
            categories.add("iptc")
        elif lowered == "comment":
            categories.add("comment")
        else:
            categories.add("text")
    return sorted(categories), sorted(set(keys))


def image_strip_metadata(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Remove EXIF, XMP, IPTC, comments, and text metadata; preserve ICC if possible."""
    ctx.check_deadline()
    path = _input_index(ctx, 0)
    input_size = path.stat().st_size
    image = _load_image(ctx)
    original_format = (image.format or "UNKNOWN").upper()
    removed_fields, removed_keys = _metadata_summary(image)
    icc_profile = image.info.get("icc_profile")
    icc_preserved = bool(icc_profile)

    if not removed_fields and original_format in _EXT_BY_FORMAT:
        image.close()
        output = ctx.copy_input_to_preferred(
            path,
            f"{path.stem}-clean.{_EXT_BY_FORMAT.get(original_format, 'png')}",
            _MIME_BY_FORMAT.get(original_format, "application/octet-stream"),
            "image",
        )
        details = {
            "metadata_removed": False,
            "removed_fields": [],
            "removed_info_keys": [],
            "icc_preserved": icc_preserved,
            "format": original_format.lower(),
            "sha256_unchanged_copy": True,
        }
        return ToolOutcome(outputs=[output], details=details)

    visual = _fresh_visual(image, keep_icc=False)
    image.close()
    output_format = original_format if original_format in _EXT_BY_FORMAT else "PNG"
    extension = _EXT_BY_FORMAT[output_format]
    tmp = ctx.new_temp(f".{extension}")
    try:
        _save_image(
            visual,
            tmp,
            output_format,
            quality=95,
            icc_profile=icc_profile if icc_preserved else None,
            png_compress_level=9 if output_format == "PNG" else None,
        )
        with Image.open(tmp) as check:
            output_has_icc = "icc_profile" in check.info
            output_has_exif = "exif" in check.info or len(check.getexif()) > 0
        if output_has_exif:
            raise WorkerError(PROCESSING_FAILED, "حذف کامل متادیتای EXIF ممکن نشد.")
        output = ctx.publish(
            tmp,
            f"{path.stem}-clean.{extension}",
            _MIME_BY_FORMAT[output_format],
            "image",
        )
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "metadata_removed": True,
        "removed_fields": removed_fields,
        "removed_info_keys": removed_keys,
        "icc_preserved": bool(icc_preserved and output_has_icc),
        "format": output_format.lower(),
        "input_bytes": input_size,
        "output_bytes": output.size_bytes,
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# Watermark helpers shared with PDF tools
# ---------------------------------------------------------------------------


@lru_cache(maxsize=1)
def _fallback_shaping_available() -> bool:
    try:
        import arabic_reshaper  # noqa: F401
        from bidi.algorithm import get_display  # noqa: F401

        return True
    except Exception:
        return False


@lru_cache(maxsize=1)
def _system_font_path() -> str | None:
    """Find a Unicode-capable font; cached because discovery can scan folders."""
    env_path = os.environ.get("ANJAMINO_FONT_PATH")
    if env_path:
        candidate = Path(env_path).expanduser()
        if candidate.is_file():
            return str(candidate)
    for candidate in _KNOWN_FONT_CANDIDATES:
        if Path(candidate).is_file():
            return candidate

    roots = [
        Path("/usr/share/fonts"),
        Path("/usr/local/share/fonts"),
        Path.home() / ".fonts",
        Path.home() / ".local/share/fonts",
        Path("/Library/Fonts"),
    ]
    if os.name == "nt":
        windir = os.environ.get("WINDIR")
        if windir:
            roots.insert(0, Path(windir) / "Fonts")
    best_path: str | None = None
    best_score = -10_000
    seen = 0
    for root in roots:
        if not root.is_dir():
            continue
        for directory, dirnames, filenames in os.walk(root, followlinks=False):
            dirnames[:] = [name for name in dirnames if not name.startswith(".")]
            for filename in filenames:
                if Path(filename).suffix.lower() not in _FONT_EXTENSIONS:
                    continue
                seen += 1
                if seen > 5000:
                    break
                lower = filename.lower()
                score = 0
                for index, hint in enumerate(_FONT_NAME_HINTS):
                    if hint in lower:
                        score += len(_FONT_NAME_HINTS) - index
                if "arabic" in lower or "naskh" in lower or "vazir" in lower:
                    score += 20
                if "bold" in lower or "italic" in lower or "oblique" in lower:
                    score -= 3
                if "mono" in lower:
                    score -= 2
                if score > best_score:
                    best_score = score
                    best_path = str(Path(directory) / filename)
            if seen > 5000:
                break
    return best_path


def _resolve_font_path(font_path: str | None) -> tuple[str | None, bool]:
    """Return (font path, explicitly requested)."""
    if font_path is not None:
        candidate = Path(font_path).expanduser()
        if not candidate.is_file():
            raise WorkerError(
                INVALID_INPUT,
                "فایل فونت پیدا نشد.",
                {"param": "font_path"},
            )
        return str(candidate.resolve()), True
    return _system_font_path(), False


def _load_render_font(
    font_path: str | None,
    size: int,
    use_raqm: bool,
    explicit: bool,
) -> tuple[ImageFont.FreeTypeFont | ImageFont.ImageFont, bool]:
    if font_path:
        layout = ImageFont.Layout.RAQM if use_raqm else ImageFont.Layout.BASIC
        try:
            return ImageFont.truetype(font_path, size=size, layout_engine=layout), True
        except OSError as exc:
            if explicit:
                raise WorkerError(
                    INVALID_INPUT,
                    "فایل فونت قابل استفاده نیست.",
                    {"param": "font_path"},
                ) from exc
    return ImageFont.load_default(size=size), False


@lru_cache(maxsize=256)
def _shape_fallback_line(line: str) -> str:
    """Reshape Arabic/Persian letters and apply the bidi algorithm for BASIC layout."""
    if not line or not _fallback_shaping_available():
        return line
    import arabic_reshaper
    from bidi.algorithm import get_display

    try:
        return str(get_display(arabic_reshaper.reshape(line)))
    except Exception:
        return line


def _needs_rtl(text: str) -> bool:
    return bool(_RTL_RE.search(text))


def _prepare_display_text(text: str, raqm: bool, fallback: bool) -> str:
    if raqm or not fallback:
        return text
    return "\n".join(_shape_fallback_line(line) for line in text.split("\n"))


def _line_width(
    draw: ImageDraw.ImageDraw,
    display_line: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    direction: str | None,
) -> float:
    kwargs: dict[str, Any] = {}
    if direction:
        kwargs["direction"] = direction
    return float(draw.textlength(display_line, font=font, **kwargs))


def _wrap_logical_line(
    logical: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    draw: ImageDraw.ImageDraw,
    *,
    raqm: bool,
    fallback: bool,
    direction: str | None,
    max_width: float | None,
) -> list[str]:
    if max_width is None:
        return [logical]
    display = _prepare_display_text(logical, raqm, fallback)
    if _line_width(draw, display, font, direction) <= max_width:
        return [logical]

    def fits(candidate: str) -> bool:
        return _line_width(draw, _prepare_display_text(candidate, raqm, fallback), font, direction) <= max_width

    lines: list[str] = []
    current = ""
    for word in logical.split(" "):
        candidate = word if not current else f"{current} {word}"
        if fits(candidate):
            current = candidate
            continue
        if current:
            lines.append(current)
            current = ""
        if fits(word):
            current = word
            continue
        chunk = ""
        for char in word:
            trial = chunk + char
            if chunk and not fits(trial):
                lines.append(chunk)
                chunk = char
            else:
                chunk = trial
        current = chunk
    if current or not lines:
        lines.append(current)
    return lines


def render_text_layer(
    text: str,
    *,
    font_size: float,
    color: tuple[int, int, int],
    opacity: int,
    max_width: int | None = None,
    max_height: int | None = None,
    font_path: str | None = None,
) -> tuple[Image.Image, dict[str, Any]]:
    """Render text to a tight RGBA layer with auto-fit wrapping and Persian shaping.

    The layer is cropped to the text bounding box. ``opacity`` is 0-255.
    If Pillow has Raqm, it shapes the original Unicode text. Otherwise the
    optional arabic-reshaper + python-bidi fallback is used with a Unicode font.
    """
    resolved_font, explicit = _resolve_font_path(font_path)
    raqm_available = bool(features.check("raqm"))
    want_raqm = bool(resolved_font) and raqm_available
    want_fallback = bool(resolved_font) and not want_raqm and _fallback_shaping_available()
    size = max(6, int(round(font_size)))
    spacing = max(2, size // 6)

    scratch = Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    draw = ImageDraw.Draw(scratch)
    display = text
    bbox = (0, 0, 1, 1)
    lines: list[str] = []
    raqm_used = False
    fallback_used = False
    using_custom_font = False

    while True:
        font, using_custom_font = _load_render_font(resolved_font, size, want_raqm, explicit)
        raqm_used = want_raqm and using_custom_font
        fallback_used = want_fallback and using_custom_font
        direction = "rtl" if (raqm_used and _needs_rtl(text)) else None
        spacing = max(2, size // 6)

        lines = []
        for paragraph in text.split("\n"):
            lines.extend(
                _wrap_logical_line(
                    paragraph,
                    font,
                    draw,
                    raqm=raqm_used,
                    fallback=fallback_used,
                    direction=direction,
                    max_width=float(max_width) if max_width is not None else None,
                )
            )
        display = _prepare_display_text("\n".join(lines), raqm_used, fallback_used)
        kwargs: dict[str, Any] = {"font": font, "spacing": spacing, "align": "center"}
        if direction:
            kwargs["direction"] = direction
        bbox = draw.multiline_textbbox((0, 0), display, **kwargs)
        width = max(1, int(math.ceil(bbox[2] - bbox[0])))
        height = max(1, int(math.ceil(bbox[3] - bbox[1])))

        width_ok = max_width is None or width <= max_width
        height_ok = max_height is None or height <= max_height
        if (width_ok and height_ok) or size <= 6:
            break
        ratio = 1.0
        if not width_ok and max_width:
            ratio = min(ratio, max_width / width)
        if not height_ok and max_height:
            ratio = min(ratio, max_height / height)
        new_size = max(6, int(size * ratio * 0.95))
        size = new_size if new_size < size else size - 1

    layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    layer_draw = ImageDraw.Draw(layer)
    kwargs = {"font": font, "spacing": spacing, "align": "center"}
    if direction:
        kwargs["direction"] = direction
    layer_draw.multiline_text(
        (-bbox[0], -bbox[1]),
        display,
        fill=(color[0], color[1], color[2], max(0, min(255, opacity))),
        **kwargs,
    )
    meta = {
        "font_source": Path(resolved_font).name if resolved_font else "pillow-default",
        "font_size_px": size,
        "width": width,
        "height": height,
        "lines": len(lines),
        "raqm": raqm_used,
        "shaping_fallback": fallback_used,
        "font_limited": not using_custom_font,
    }
    return layer, meta


def image_watermark_text(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Overlay text on an image at a chosen position with opacity and color."""
    path = _input_index(ctx, 0)
    text = str_param(params, "text", required=True, allow_empty=False, max_length=1000)
    assert text is not None
    position = enum_param(params, "position", _WATERMARK_POSITIONS, "bottom-right")
    assert position is not None
    opacity = int_param(params, "opacity", 180, minimum=1, maximum=255)
    assert opacity is not None
    font_size_percent = number_param(params, "font_size_percent", 5.0, minimum=1.0, maximum=100.0)
    assert font_size_percent is not None
    color = parse_color(params, "color", "#ffffff")
    font_path = str_param(params, "font_path", None, allow_empty=False)

    image = _load_image(ctx)
    original_format = (image.format or "UNKNOWN").upper()
    base = _fresh_visual(image)
    image.close()
    width, height = base.size
    margin = max(4, int(round(min(width, height) * 0.02)))
    max_width = max(1, width - 2 * margin)
    max_height = max(1, int(height * 0.8))
    requested_font_px = max(6, int(round(min(width, height) * font_size_percent / 100.0)))

    layer, layer_meta = render_text_layer(
        text,
        font_size=requested_font_px,
        color=color,
        opacity=opacity,
        max_width=max_width,
        max_height=max_height,
        font_path=font_path,
    )
    layer_width, layer_height = layer.size
    if layer_width > width or layer_height > height:
        layer = layer.crop((0, 0, min(layer_width, width), min(layer_height, height)))
        layer_width, layer_height = layer.size

    if position.endswith("left"):
        x = margin
    elif position.endswith("right"):
        x = width - layer_width - margin
    else:
        x = (width - layer_width) // 2
    if position.startswith("top"):
        y = margin
    elif position.startswith("bottom"):
        y = height - layer_height - margin
    else:
        y = (height - layer_height) // 2
    x = max(0, min(x, width - layer_width))
    y = max(0, min(y, height - layer_height))

    output_format = original_format if original_format in _SUPPORTED_KEEP_FORMATS else "PNG"
    extension = _EXT_BY_FORMAT[output_format]
    canvas = base.convert("RGBA")
    canvas.alpha_composite(layer, dest=(x, y))
    if output_format == "JPEG":
        final_image = canvas.convert("RGB")
    elif _has_alpha(base):
        final_image = canvas
    else:
        final_image = canvas.convert("RGB")

    tmp = ctx.new_temp(f".{extension}")
    try:
        _save_image(final_image, tmp, output_format, 92)
        output = ctx.publish(
            tmp,
            f"{path.stem}-watermarked.{extension}",
            _MIME_BY_FORMAT[output_format],
            "image",
        )
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "text_length": len(text),
        "position": position,
        "opacity": opacity,
        "font_size_percent": font_size_percent,
        "requested_font_px": requested_font_px,
        "effective_font_px": layer_meta["font_size_px"],
        "color": rgb_to_hex(color),
        "x": x,
        "y": y,
        "layer_width": layer_width,
        "layer_height": layer_height,
        "output_format": output_format.lower(),
        "font_source": layer_meta["font_source"],
        "raqm": layer_meta["raqm"],
        "shaping_fallback": layer_meta["shaping_fallback"],
        "font_limited": layer_meta["font_limited"],
    }
    return ToolOutcome(outputs=[output], details=details)
