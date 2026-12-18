"""QR generation and offline QR scanning tools."""

from __future__ import annotations

import hashlib
from typing import Any

import qrcode
from PIL import Image, ImageDraw, ImageOps
from qrcode import exceptions as qr_exceptions

from ..contracts import JobContext, ToolOutcome
from ..errors import INVALID_INPUT, UNSUPPORTED_FORMAT, WorkerError
from ..safety import enum_param, int_param, str_param
from .images import _load_image, parse_color, rgb_to_hex

_ERROR_CORRECTION = {
    "L": qrcode.constants.ERROR_CORRECT_L,
    "M": qrcode.constants.ERROR_CORRECT_M,
    "Q": qrcode.constants.ERROR_CORRECT_Q,
    "H": qrcode.constants.ERROR_CORRECT_H,
}
_MAX_QR_TEXT_BYTES = 65_536


def _qr_text(ctx: JobContext, params: dict[str, Any]) -> str:
    """Use params.text when given, otherwise read one UTF-8 text input file."""
    override = params.get("text")
    if override is not None:
        text = str_param(params, "text", required=True, allow_empty=False)
        assert text is not None
        return text
    if not ctx.input_paths:
        raise WorkerError(
            INVALID_INPUT,
            "برای ساخت QR متن را در params.text بدهید یا یک فایل متنی UTF-8 وارد کنید.",
            {"param": "text"},
        )
    path = ctx.input_paths[0]
    with open(path, "rb") as handle:
        raw = handle.read(_MAX_QR_TEXT_BYTES + 1)
    if len(raw) > _MAX_QR_TEXT_BYTES:
        raise WorkerError(
            INVALID_INPUT,
            "متن ورودی برای کد QR بیش از حد طولانی است.",
            {"max_text_bytes": _MAX_QR_TEXT_BYTES},
        )
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise WorkerError(
            INVALID_INPUT,
            "فایل متنی باید با کدگذاری UTF-8 باشد.",
            {"file_name": path.name},
        ) from exc
    if not text:
        raise WorkerError(INVALID_INPUT, "متن ورودی برای ساخت QR خالی است.", {"file_name": path.name})
    return text


def _render_qr_png(
    matrix: list[list[bool]],
    size: int,
    foreground: tuple[int, int, int],
    background: tuple[int, int, int],
) -> bytes:
    from io import BytesIO

    modules = len(matrix)
    module_px = size // modules
    offset = (size - modules * module_px) // 2
    canvas = Image.new("RGB", (size, size), background)
    draw = ImageDraw.Draw(canvas)
    for row_index, row in enumerate(matrix):
        column = 0
        while column < modules:
            if not row[column]:
                column += 1
                continue
            start = column
            while column < modules and row[column]:
                column += 1
            x0 = offset + start * module_px
            x1 = offset + column * module_px - 1
            y0 = offset + row_index * module_px
            y1 = offset + (row_index + 1) * module_px - 1
            draw.rectangle((x0, y0, x1, y1), fill=foreground)
    buffer = BytesIO()
    canvas.save(buffer, format="PNG", optimize=False)
    return buffer.getvalue()


def _render_qr_svg(
    matrix: list[list[bool]],
    size: int,
    foreground: tuple[int, int, int],
    background: tuple[int, int, int],
) -> str:
    modules = len(matrix)
    commands: list[str] = []
    for row_index, row in enumerate(matrix):
        column = 0
        while column < modules:
            if not row[column]:
                column += 1
                continue
            start = column
            while column < modules and row[column]:
                column += 1
            length = column - start
            commands.append(f"M{start} {row_index}h{length}v1h-{length}z")
    fg_hex = rgb_to_hex(foreground)
    bg_hex = rgb_to_hex(background)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
        f'viewBox="0 0 {modules} {modules}" shape-rendering="crispEdges">\n'
        f'  <rect width="{modules}" height="{modules}" fill="{bg_hex}"/>\n'
        f'  <path d="{" ".join(commands)}" fill="{fg_hex}"/>\n'
        "</svg>\n"
    )


def qr_generate(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Generate a PNG or SVG QR code from params.text or a UTF-8 text file."""
    ctx.check_deadline()
    text = _qr_text(ctx, params)
    size = int_param(params, "size", 512, minimum=64, maximum=4096)
    assert size is not None
    error_correction = enum_param(params, "error_correction", ("L", "M", "Q", "H"), "M")
    assert error_correction is not None
    error_correction = error_correction.upper()
    output_format = enum_param(params, "format", ("png", "svg"), "png")
    assert output_format is not None
    foreground = parse_color(params, "foreground", "#000000")
    background = parse_color(params, "background", "#ffffff")
    if foreground == background:
        raise WorkerError(
            INVALID_INPUT,
            "رنگ پیش‌زمینه و پس‌زمینه QR نباید یکسان باشد.",
            {"param": "foreground"},
        )

    try:
        qr_code = qrcode.QRCode(
            version=None,
            error_correction=_ERROR_CORRECTION[error_correction],
            box_size=1,
            border=4,
        )
        qr_code.add_data(text)
        qr_code.make(fit=True)
        matrix = qr_code.get_matrix()
    except qr_exceptions.DataOverflowError as exc:
        raise WorkerError(
            INVALID_INPUT,
            "متن برای ظرفیت کد QR بیش از حد طولانی است.",
            {"text_bytes": len(text.encode("utf-8"))},
        ) from exc
    except (ValueError, TypeError) as exc:
        raise WorkerError(INVALID_INPUT, "ساخت کد QR با این مشخصات ممکن نشد.") from exc

    modules = len(matrix)
    if modules > size:
        raise WorkerError(
            INVALID_INPUT,
            "اندازه انتخاب‌شده برای این متن کافی نیست؛ اندازه بزرگ‌تری انتخاب کنید.",
            {"size": size, "required_minimum_modules": modules, "error_correction": error_correction},
        )

    text_bytes = text.encode("utf-8")
    details: dict[str, Any] = {
        "format": output_format,
        "size": size,
        "modules": modules,
        "border_modules": 4,
        "error_correction": error_correction,
        "text_length": len(text),
        "text_utf8_bytes": len(text_bytes),
        "text_sha256": hashlib.sha256(text_bytes).hexdigest(),
        "foreground": rgb_to_hex(foreground),
        "background": rgb_to_hex(background),
        "qr_version": int(qr_code.version),
    }

    if output_format == "png":
        module_px = size // modules
        png_bytes = _render_qr_png(matrix, size, foreground, background)
        output = ctx.write_bytes("anjamino-qr.png", png_bytes, "image/png", "image")
        details["module_pixels"] = module_px
        details["quiet_zone_pixels"] = 4 * module_px
    else:
        svg_text = _render_qr_svg(matrix, size, foreground, background)
        output = ctx.write_text("anjamino-qr.svg", svg_text, "image/svg+xml", "image")
    details["output_bytes"] = output.size_bytes
    return ToolOutcome(outputs=[output], details=details)


def qr_scan(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Decode QR code payloads from a raster image with OpenCV, fully offline."""
    ctx.check_deadline()
    try:
        import cv2
        import numpy as np
    except Exception as exc:
        raise WorkerError(
            UNSUPPORTED_FORMAT,
            "خواندن کد QR در این نسخه فعال نیست؛ کتابخانه OpenCV در دسترس نیست.",
            {"reason": "opencv_unavailable"},
        ) from exc

    image = _load_image(ctx)
    try:
        try:
            visual = ImageOps.exif_transpose(image)
        except Exception:
            visual = image.copy()
        if visual is image:
            visual = image.copy()
        rgb_image = visual.convert("RGB")
        rgb_array = np.array(rgb_image)
    finally:
        image.close()
    ctx.check_deadline()

    bgr = cv2.cvtColor(rgb_array, cv2.COLOR_RGB2BGR)
    detector = cv2.QRCodeDetector()
    texts: list[str] = []
    try:
        try:
            ok, decoded_info, _points, _straight = detector.detectAndDecodeMulti(bgr)
            if ok and decoded_info:
                texts = [str(item) for item in decoded_info if item]
        except Exception:
            texts = []
        if not texts:
            try:
                data, _points, _straight = detector.detectAndDecode(bgr)
                if data:
                    texts = [str(data)]
            except Exception:
                texts = []
    finally:
        ctx.check_deadline()

    if not texts:
        raise WorkerError(
            INVALID_INPUT,
            "هیچ کد QR قابل خواندن در تصویر پیدا نشد.",
            {"file_name": ctx.input_paths[0].name},
        )

    if len(texts) == 1:
        output = ctx.write_text("qr-content.txt", texts[0], "text/plain", "text")
        output_format = "txt"
    else:
        payload = {"count": len(texts), "texts": texts}
        output = ctx.write_json("qr-content.json", payload, "application/json", "text")
        output_format = "json"
    details = {
        "qr_count": len(texts),
        "texts": texts,
        "text_lengths": [len(text) for text in texts],
        "output_format": output_format,
        "file_name": ctx.input_paths[0].name,
    }
    return ToolOutcome(outputs=[output], details=details)
