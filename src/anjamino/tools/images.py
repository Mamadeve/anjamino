from __future__ import annotations

import io
from pathlib import Path

from PIL import Image, ImageOps

from ..models import Artifact, InputKind

FORMATS = {
    "jpg": ("JPEG", ".jpg"), "jpeg": ("JPEG", ".jpg"), "png": ("PNG", ".png"),
    "webp": ("WEBP", ".webp"), "bmp": ("BMP", ".bmp"), "gif": ("GIF", ".gif"),
}


def _open(artifact: Artifact) -> Image.Image:
    if not isinstance(artifact.data, bytes):
        raise ValueError("image tools need image bytes")
    image = Image.open(io.BytesIO(artifact.data))
    image.load()
    return ImageOps.exif_transpose(image)


def _save(image: Image.Image, artifact: Artifact, fmt: str, **options) -> Artifact:
    pil_format, suffix = FORMATS[fmt.lower()]
    if pil_format == "JPEG" and image.mode not in ("RGB", "L"):
        background = Image.new("RGB", image.size, "white")
        if "A" in image.getbands():
            background.paste(image, mask=image.getchannel("A"))
        else:
            background.paste(image)
        image = background
    buffer = io.BytesIO()
    image.save(buffer, format=pil_format, **options)
    stem = Path(artifact.filename or "image").stem
    return Artifact(
        kind=InputKind.IMAGE,
        data=buffer.getvalue(),
        filename=f"{stem}{suffix}",
        metadata={"width": image.width, "height": image.height,
                  "size_bytes": len(buffer.getvalue())},
    )


def inspect_image(artifact: Artifact, params: dict) -> Artifact:
    image = _open(artifact)
    summary = (
        f"format: {image.format or '-'}\nwidth: {image.width}\n"
        f"height: {image.height}\nmode: {image.mode}\n"
        f"size_bytes: {len(artifact.data)}"
    )
    return Artifact(kind=InputKind.TEXT, data=summary,
                    metadata={"width": image.width, "height": image.height})


def convert_image(artifact: Artifact, params: dict) -> Artifact:
    fmt = str(params.get("format", "png")).lower()
    if fmt not in FORMATS:
        raise ValueError(f"unsupported image format: {fmt}")
    return _save(_open(artifact), artifact, fmt)


def resize_image(artifact: Artifact, params: dict) -> Artifact:
    image = _open(artifact)
    width, height, scale = params.get("width"), params.get("height"), params.get("scale")
    if scale:
        width, height = round(image.width * float(scale)), round(image.height * float(scale))
    elif width and not height:
        height = round(image.height * int(width) / image.width)
    elif height and not width:
        width = round(image.width * int(height) / image.height)
    if not width or not height:
        raise ValueError("resize_image needs width, height, or scale")
    resized = image.resize((max(1, int(width)), max(1, int(height))), Image.LANCZOS)
    return _save(resized, artifact, str(params.get("format", "png")))


def compress_image(artifact: Artifact, params: dict) -> Artifact:
    image = _open(artifact)
    max_dimension = params.get("max_dimension")
    if max_dimension and max(image.size) > int(max_dimension):
        image.thumbnail((int(max_dimension), int(max_dimension)), Image.LANCZOS)
    fmt = str(params.get("format", "webp")).lower()
    quality = max(1, min(int(params.get("quality", 82)), 100))
    options = {"quality": quality, "optimize": True} if fmt in ("jpg", "jpeg", "webp") else {}
    return _save(image, artifact, fmt, **options)


def transform_image(artifact: Artifact, params: dict) -> Artifact:
    image = _open(artifact)
    operation = str(params.get("operation", "grayscale")).lower()
    if operation == "grayscale":
        image = ImageOps.grayscale(image)
    elif operation == "flip_horizontal":
        image = ImageOps.mirror(image)
    elif operation == "flip_vertical":
        image = ImageOps.flip(image)
    elif operation == "rotate":
        image = image.rotate(float(params.get("degrees", 90)), expand=True)
    elif operation == "invert":
        image = ImageOps.invert(image.convert("RGB"))
    else:
        raise ValueError(f"unknown image operation: {operation}")
    return _save(image, artifact, str(params.get("format", "png")))


def strip_metadata(artifact: Artifact, params: dict) -> Artifact:
    image = _open(artifact)
    clean = Image.new(image.mode, image.size)
    clean.putdata(list(image.getdata()))
    return _save(clean, artifact, str(params.get("format", "png")))
