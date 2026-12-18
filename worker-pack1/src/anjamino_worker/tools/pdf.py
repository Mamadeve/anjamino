"""PDF tools implemented with PyMuPDF and pypdf."""

from __future__ import annotations

import io
import math
import re
import zipfile
from pathlib import Path
from typing import Any

import pymupdf
from PIL import Image

from ..contracts import JobContext, ToolOutcome
from ..errors import (
    INVALID_INPUT,
    LIMIT_EXCEEDED,
    NO_IMPROVEMENT,
    PASSWORD_REQUIRED,
    PROCESSING_FAILED,
    UNSUPPORTED_FORMAT,
    WRONG_PASSWORD,
    WorkerError,
)
from ..safety import enum_param, int_param, number_param, str_param
from .images import render_text_layer

_PDF_MIME = "application/pdf"
_PERSIAN_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩،", "01234567890123456789,")
_PAGE_SEGMENT_RE = re.compile(r"^(\d+)(?:\s*-\s*(\d+))?$")


# ---------------------------------------------------------------------------
# Opening, validation, and page parsing
# ---------------------------------------------------------------------------


def _input_path(ctx: JobContext, index: int = 0) -> Path:
    if index >= len(ctx.input_paths):
        raise WorkerError(INVALID_INPUT, "فایل PDF ورودی پیدا نشد.")
    return ctx.input_paths[index]


def _check_pdf_header(ctx: JobContext, index: int = 0) -> Path:
    path = _input_path(ctx, index)
    with open(path, "rb") as handle:
        head = handle.read(1024)
    if not head:
        raise WorkerError(INVALID_INPUT, "فایل PDF خالی است.", {"file_name": path.name})
    if b"%PDF-" not in head:
        raise WorkerError(
            UNSUPPORTED_FORMAT,
            "فایل ورودی یک PDF معتبر نیست.",
            {"file_name": path.name},
        )
    return path


def _open_raw_pdf(ctx: JobContext, index: int = 0) -> pymupdf.Document:
    path = _check_pdf_header(ctx, index)
    ctx.check_deadline()
    try:
        return pymupdf.open(str(path))
    except Exception as exc:
        raise WorkerError(
            INVALID_INPUT,
            "فایل PDF معتبر نیست یا خراب است.",
            {"file_name": path.name},
        ) from exc


def _validate_page_count(ctx: JobContext, page_count: int) -> None:
    if page_count <= 0:
        raise WorkerError(INVALID_INPUT, "فایل PDF هیچ صفحه‌ای ندارد.")
    if page_count > ctx.limits.max_pdf_pages:
        raise WorkerError(
            LIMIT_EXCEEDED,
            "تعداد صفحات PDF از حد مجاز بیشتر است.",
            {"page_count": page_count, "max_pdf_pages": ctx.limits.max_pdf_pages},
        )


def _open_unlocked_pdf(ctx: JobContext, index: int = 0) -> pymupdf.Document:
    """Open a PDF for a tool that needs access; reject password-protected files."""
    doc = _open_raw_pdf(ctx, index)
    try:
        if doc.needs_pass:
            raise WorkerError(
                PASSWORD_REQUIRED,
                "این فایل PDF رمز دارد؛ برای ادامه رمز لازم است.",
                {"file_name": _input_path(ctx, index).name},
            )
        _validate_page_count(ctx, int(doc.page_count))
    except Exception:
        doc.close()
        raise
    return doc


def parse_page_ranges(spec: str, page_count: int) -> list[int]:
    """Parse a 1-based page selection such as ``1-3,5,8-10`` into page numbers.

    Persian/Arabic digits and commas are accepted. Ranges are inclusive.
    Duplicate, reversed, zero, out-of-range, and malformed selections are rejected.
    """
    if not isinstance(spec, str):
        raise WorkerError(INVALID_INPUT, "پارامتر «pages» باید رشته متنی باشد.", {"param": "pages"})
    if isinstance(page_count, bool) or not isinstance(page_count, int) or page_count < 1:
        raise WorkerError(INVALID_INPUT, "تعداد صفحات PDF معتبر نیست.")
    normalized = spec.translate(_PERSIAN_DIGITS).strip()
    if not normalized:
        raise WorkerError(
            INVALID_INPUT,
            "پارامتر «pages» نباید خالی باشد؛ نمونه درست: 1-3,5,8-10",
            {"param": "pages"},
        )
    pages: list[int] = []
    seen: set[int] = set()
    for raw_segment in normalized.split(","):
        segment = raw_segment.strip()
        match = _PAGE_SEGMENT_RE.fullmatch(segment)
        if not match:
            raise WorkerError(
                INVALID_INPUT,
                "قالب محدوده صفحات معتبر نیست؛ نمونه درست: 1-3,5,8-10",
                {"param": "pages", "value": spec[:100]},
            )
        start = int(match.group(1))
        end = int(match.group(2)) if match.group(2) is not None else start
        if start < 1 or end < 1 or start > end:
            raise WorkerError(
                INVALID_INPUT,
                "محدوده صفحات باید عددی مثبت و صعودی باشد.",
                {"param": "pages", "segment": segment[:100]},
            )
        if end > page_count:
            raise WorkerError(
                INVALID_INPUT,
                "شماره صفحه در محدوده PDF نیست.",
                {"param": "pages", "segment": segment[:100], "page_count": page_count},
            )
        for page_number in range(start, end + 1):
            if page_number in seen:
                raise WorkerError(
                    INVALID_INPUT,
                    "شماره صفحه تکراری در پارامتر «pages» مجاز نیست.",
                    {"param": "pages", "page": page_number},
                )
            seen.add(page_number)
            pages.append(page_number)
    return pages


def _selected_pages(ctx: JobContext, doc: pymupdf.Document, params: dict[str, Any]) -> list[int]:
    raw_pages = params.get("pages")
    if raw_pages is None:
        return list(range(1, int(doc.page_count) + 1))
    return parse_page_ranges(raw_pages, int(doc.page_count))


def _save_tmp(ctx: JobContext, doc: pymupdf.Document, suffix: str = ".pdf") -> Path:
    tmp = ctx.new_temp(suffix)
    try:
        doc.save(
            str(tmp),
            garbage=4,
            deflate=True,
            deflate_images=True,
            deflate_fonts=True,
            clean=True,
        )
    except Exception:
        ctx.discard_temp(tmp)
        raise
    return tmp


# ---------------------------------------------------------------------------
# pdf.inspect
# ---------------------------------------------------------------------------


def pdf_inspect(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Return page count, page sizes, metadata, encryption, and text presence."""
    ctx.check_deadline()
    path = _input_path(ctx, 0)
    with _open_raw_pdf(ctx, 0) as doc:
        encrypted = bool(doc.is_encrypted)
        needs_password = bool(doc.needs_pass)
        try:
            page_count = int(doc.page_count)
        except Exception:
            page_count = None
        if page_count is not None and page_count > 0:
            _validate_page_count(ctx, page_count)

        metadata: dict[str, str] = {}
        try:
            raw_metadata = doc.metadata or {}
            metadata = {
                str(key): str(value)
                for key, value in raw_metadata.items()
                if value is not None and str(value) != ""
            }
        except Exception:
            metadata = {}

        pages: list[dict[str, Any]] = []
        page_sizes: list[dict[str, float]] = []
        seen_sizes: set[tuple[float, float]] = set()
        has_text: bool | None = None
        pages_with_text: int | None = None
        text_characters: int | None = None

        if not needs_password and page_count is not None:
            pages_with_text = 0
            text_characters = 0
            for index, page in enumerate(doc):
                ctx.check_deadline()
                rect = page.rect
                text = page.get_text("text") or ""
                stripped = text.strip()
                chars = len(stripped)
                page_has_text = bool(stripped)
                if page_has_text:
                    pages_with_text += 1
                text_characters += chars
                size_key = (round(float(rect.width), 2), round(float(rect.height), 2))
                if size_key not in seen_sizes:
                    seen_sizes.add(size_key)
                    page_sizes.append({"width_pt": size_key[0], "height_pt": size_key[1]})
                pages.append(
                    {
                        "page": index + 1,
                        "width_pt": round(float(rect.width), 2),
                        "height_pt": round(float(rect.height), 2),
                        "rotation": int(page.rotation),
                        "has_text": page_has_text,
                        "text_chars": chars,
                    }
                )
            has_text = pages_with_text > 0

        details: dict[str, Any] = {
            "file_name": path.name,
            "file_size_bytes": path.stat().st_size,
            "page_count": page_count,
            "page_sizes": page_sizes,
            "pages": pages,
            "metadata": metadata,
            "encrypted": encrypted,
            "needs_password": needs_password,
            "has_text": has_text,
            "pages_with_text": pages_with_text,
            "text_characters": text_characters,
        }

    output = ctx.write_json(f"{path.stem}-info.json", details)
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# pdf.compress
# ---------------------------------------------------------------------------


def pdf_compress(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Recompress embedded raster images as JPEG and optimise PDF streams."""
    path = _input_path(ctx, 0)
    input_size = path.stat().st_size
    image_dpi = number_param(params, "image_dpi", 150.0, minimum=36.0, maximum=1200.0)
    assert image_dpi is not None
    jpeg_quality = int_param(params, "jpeg_quality", 75, minimum=1, maximum=100)
    assert jpeg_quality is not None
    grayscale = bool(params.get("grayscale", False))
    if "grayscale" in params and params["grayscale"] is not None and not isinstance(params["grayscale"], bool):
        raise WorkerError(INVALID_INPUT, "پارامتر «grayscale» باید true یا false باشد.", {"param": "grayscale"})

    images_found = 0
    images_replaced = 0
    images_skipped = 0
    replaced_xrefs: list[int] = []
    skip_reasons: dict[str, int] = {}

    def skip(reason: str) -> None:
        nonlocal images_skipped
        images_skipped += 1
        skip_reasons[reason] = skip_reasons.get(reason, 0) + 1

    tmp: Path | None = None
    with _open_unlocked_pdf(ctx, 0) as doc:
        seen_xrefs: set[int] = set()
        for page_index in range(int(doc.page_count)):
            ctx.check_deadline()
            page = doc[page_index]
            try:
                page_images = page.get_images(full=True)
            except Exception:
                continue
            for image_info in page_images:
                ctx.check_deadline()
                xref = int(image_info[0])
                if xref in seen_xrefs:
                    continue
                seen_xrefs.add(xref)
                images_found += 1
                try:
                    extracted = doc.extract_image(xref)
                except Exception:
                    skip("extract_failed")
                    continue
                if not extracted or not extracted.get("image"):
                    skip("no_image_data")
                    continue
                if extracted.get("smask", 0) or extracted.get("mask", 0):
                    skip("alpha_or_mask")
                    continue
                try:
                    if doc.xref_get_key(xref, "SMask") != ("null", "null"):
                        skip("alpha_or_mask")
                        continue
                    if doc.xref_get_key(xref, "Mask") != ("null", "null"):
                        skip("alpha_or_mask")
                        continue
                except Exception:
                    pass
                width = int(extracted.get("width") or 0)
                height = int(extracted.get("height") or 0)
                if width <= 0 or height <= 0 or width * height > ctx.limits.max_pixels:
                    skip("too_large")
                    continue
                try:
                    rects = page.get_image_rects(xref)
                    rect = max(rects, key=lambda item: item.width * item.height) if rects else None
                except Exception:
                    rect = None
                if rect is None or rect.width <= 0 or rect.height <= 0:
                    skip("no_placement")
                    continue

                target_width = max(1, int(round(rect.width / 72.0 * image_dpi)))
                target_height = max(1, int(round(rect.height / 72.0 * image_dpi)))
                scale = min(1.0, target_width / width, target_height / height)
                new_width = max(1, int(round(width * scale)))
                new_height = max(1, int(round(height * scale)))
                if new_width > width or new_height > height:
                    new_width, new_height = width, height

                try:
                    with Image.open(io.BytesIO(extracted["image"])) as source_image:
                        if int(getattr(source_image, "n_frames", 1)) > 1:
                            skip("animated")
                            continue
                        if source_image.mode in ("RGBA", "LA", "PA", "RGBa", "La") or "transparency" in source_image.info:
                            skip("alpha_or_mask")
                            continue
                        source_image.load()
                        if grayscale:
                            candidate_image = source_image.convert("L")
                        elif source_image.mode in ("RGB", "L"):
                            candidate_image = source_image.copy()
                        else:
                            candidate_image = source_image.convert("RGB")
                except Exception:
                    skip("decode_failed")
                    continue

                if (new_width, new_height) != (width, height):
                    candidate_image = candidate_image.resize((new_width, new_height), Image.Resampling.LANCZOS)
                buffer = io.BytesIO()
                try:
                    candidate_image.save(
                        buffer,
                        format="JPEG",
                        quality=jpeg_quality,
                        optimize=True,
                        progressive=True,
                    )
                except Exception:
                    skip("encode_failed")
                    continue
                candidate_bytes = buffer.getvalue()
                original_bytes = extracted["image"]
                if len(candidate_bytes) >= len(original_bytes):
                    skip("not_smaller")
                    continue
                try:
                    page.replace_image(xref, stream=candidate_bytes)
                except Exception:
                    skip("replace_failed")
                    continue
                images_replaced += 1
                replaced_xrefs.append(xref)
            ctx.check_deadline()

        tmp = ctx.new_temp(".pdf")
        try:
            doc.save(
                str(tmp),
                garbage=4,
                deflate=True,
                deflate_images=True,
                deflate_fonts=True,
                clean=True,
            )
        except Exception as exc:
            ctx.discard_temp(tmp)
            raise WorkerError(
                PROCESSING_FAILED,
                "ذخیره PDF فشرده‌شده ممکن نشد.",
                {"error_type": type(exc).__name__},
            ) from exc

    assert tmp is not None
    try:
        output_size = tmp.stat().st_size
        if output_size >= input_size:
            raise WorkerError(
                NO_IMPROVEMENT,
                "فایل PDF خروجی کوچک‌تر از ورودی نیست؛ فایل جدیدی ساخته نشد.",
                {
                    "input_bytes": input_size,
                    "output_bytes": output_size,
                    "images_found": images_found,
                    "images_replaced": images_replaced,
                },
            )
        output = ctx.publish(tmp, f"{path.stem}-compressed.pdf", _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "image_dpi": image_dpi,
        "jpeg_quality": jpeg_quality,
        "grayscale": grayscale,
        "images_found": images_found,
        "images_replaced": images_replaced,
        "images_skipped": images_skipped,
        "skip_reasons": skip_reasons,
        "replaced_xrefs": replaced_xrefs,
        "input_bytes": input_size,
        "output_bytes": output.size_bytes,
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# pdf.merge and pdf.split
# ---------------------------------------------------------------------------


def pdf_merge(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Merge multiple PDF inputs in their given order."""
    ctx.check_deadline()
    merged = pymupdf.open()
    inputs_info: list[dict[str, Any]] = []
    total_pages = 0
    tmp: Path | None = None
    try:
        for index, source_path in enumerate(ctx.input_paths):
            ctx.check_deadline()
            source = _open_unlocked_pdf(ctx, index)
            try:
                page_count = int(source.page_count)
                total_pages += page_count
                if total_pages > ctx.limits.max_pdf_pages:
                    raise WorkerError(
                        LIMIT_EXCEEDED,
                        "تعداد کل صفحات PDF خروجی از حد مجاز بیشتر است.",
                        {
                            "total_pages": total_pages,
                            "max_pdf_pages": ctx.limits.max_pdf_pages,
                        },
                    )
                merged.insert_pdf(source)
                inputs_info.append(
                    {
                        "file_name": source_path.name,
                        "page_count": page_count,
                        "order": index,
                    }
                )
            finally:
                source.close()
        tmp = ctx.new_temp(".pdf")
        try:
            merged.save(str(tmp), garbage=4, deflate=True, deflate_images=True, deflate_fonts=True)
        except Exception as exc:
            ctx.discard_temp(tmp)
            raise WorkerError(
                PROCESSING_FAILED,
                "ذخیره PDF ادغام‌شده ممکن نشد.",
                {"error_type": type(exc).__name__},
            ) from exc
    except Exception:
        if tmp is not None:
            ctx.discard_temp(tmp)
        merged.close()
        raise
    merged.close()

    assert tmp is not None
    try:
        output = ctx.publish(tmp, "merged.pdf", _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "inputs": inputs_info,
        "input_count": len(inputs_info),
        "total_pages": total_pages,
        "output_file": output.name,
    }
    return ToolOutcome(outputs=[output], details=details)


def pdf_split(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Split selected pages into one PDF (single) or one PDF per page (separate)."""
    path = _input_path(ctx, 0)
    mode = enum_param(params, "mode", ("single", "separate"), "separate")
    assert mode is not None

    outputs = []
    with _open_unlocked_pdf(ctx, 0) as doc:
        selected = _selected_pages(ctx, doc, params)
        if mode == "single":
            result_doc = pymupdf.open()
            tmp: Path | None = None
            try:
                for page_number in selected:
                    ctx.check_deadline()
                    result_doc.insert_pdf(doc, from_page=page_number - 1, to_page=page_number - 1)
                tmp = ctx.new_temp(".pdf")
                try:
                    result_doc.save(str(tmp), garbage=4, deflate=True, deflate_images=True, deflate_fonts=True)
                except Exception:
                    ctx.discard_temp(tmp)
                    raise
            finally:
                result_doc.close()
            assert tmp is not None
            try:
                output = ctx.publish(
                    tmp,
                    f"{path.stem}-pages.pdf",
                    _PDF_MIME,
                    "pdf",
                )
            except Exception:
                ctx.discard_temp(tmp)
                raise
            outputs.append(output)
        else:
            for page_number in selected:
                ctx.check_deadline()
                result_doc = pymupdf.open()
                tmp = None
                try:
                    result_doc.insert_pdf(doc, from_page=page_number - 1, to_page=page_number - 1)
                    tmp = ctx.new_temp(".pdf")
                    try:
                        result_doc.save(
                            str(tmp),
                            garbage=4,
                            deflate=True,
                            deflate_images=True,
                            deflate_fonts=True,
                        )
                    except Exception:
                        ctx.discard_temp(tmp)
                        raise
                finally:
                    result_doc.close()
                assert tmp is not None
                try:
                    output = ctx.publish(
                        tmp,
                        f"{path.stem}-page-{page_number:04d}.pdf",
                        _PDF_MIME,
                        "pdf",
                    )
                except Exception:
                    ctx.discard_temp(tmp)
                    raise
                outputs.append(output)
                ctx.check_deadline()

    details = {
        "mode": mode,
        "selected_pages": selected,
        "selected_page_count": len(selected),
        "output_count": len(outputs),
    }
    return ToolOutcome(outputs=outputs, details=details)


# ---------------------------------------------------------------------------
# pdf.extract_text and pdf.to_images
# ---------------------------------------------------------------------------


def pdf_extract_text(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Extract UTF-8 text with explicit page separators."""
    path = _input_path(ctx, 0)
    chunks: list[str] = []
    pages_with_text = 0
    total_characters = 0
    with _open_unlocked_pdf(ctx, 0) as doc:
        selected = _selected_pages(ctx, doc, params)
        for page_number in selected:
            ctx.check_deadline()
            page = doc[page_number - 1]
            text = page.get_text("text") or ""
            stripped = text.strip()
            if stripped:
                pages_with_text += 1
            total_characters += len(stripped)
            chunks.append(f"--- Page {page_number} ---\n{text.rstrip()}\n")
    output_text = "\n".join(chunks)
    output = ctx.write_text(f"{path.stem}-text.txt", output_text, "text/plain", "text")
    details = {
        "selected_pages": selected,
        "page_count": len(selected),
        "pages_with_text": pages_with_text,
        "empty_pages": len(selected) - pages_with_text,
        "text_characters": total_characters,
        "output_bytes": output.size_bytes,
    }
    return ToolOutcome(outputs=[output], details=details)


def pdf_to_images(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Render selected PDF pages to PNG/JPEG; multiple pages are returned as a ZIP."""
    path = _input_path(ctx, 0)
    dpi = number_param(params, "dpi", 150.0, minimum=10.0, maximum=1200.0)
    assert dpi is not None
    image_format = enum_param(params, "format", ("png", "jpeg"), "png")
    assert image_format is not None
    extension = "png" if image_format == "png" else "jpg"
    render_dpi = max(1, int(round(dpi)))
    rendered: list[tuple[int, Path]] = []
    output: Any = None
    zipped = False
    try:
        with _open_unlocked_pdf(ctx, 0) as doc:
            selected = _selected_pages(ctx, doc, params)
            for page_number in selected:
                ctx.check_deadline()
                page = doc[page_number - 1]
                estimated_width = max(1, int(math.ceil(float(page.rect.width) * render_dpi / 72.0)))
                estimated_height = max(1, int(math.ceil(float(page.rect.height) * render_dpi / 72.0)))
                estimated_pixels = estimated_width * estimated_height
                if estimated_pixels > ctx.limits.max_pixels:
                    raise WorkerError(
                        LIMIT_EXCEEDED,
                        "تعداد پیکسل‌های تصویر صفحه از حد مجاز بیشتر است.",
                        {
                            "page": page_number,
                            "max_pixels": ctx.limits.max_pixels,
                            "estimated_pixels": estimated_pixels,
                        },
                    )
                pixmap = page.get_pixmap(dpi=render_dpi, alpha=False, colorspace=pymupdf.csRGB)
                actual_pixels = int(pixmap.width) * int(pixmap.height)
                if actual_pixels > ctx.limits.max_pixels:
                    raise WorkerError(
                        LIMIT_EXCEEDED,
                        "تعداد پیکسل‌های تصویر صفحه از حد مجاز بیشتر است.",
                        {
                            "page": page_number,
                            "max_pixels": ctx.limits.max_pixels,
                            "pixels": actual_pixels,
                        },
                    )
                if image_format == "png":
                    page_bytes = pixmap.tobytes("png")
                else:
                    page_bytes = pixmap.tobytes("jpeg", jpg_quality=90)
                tmp_image = ctx.new_temp(f".{extension}")
                tmp_image.write_bytes(page_bytes)
                rendered.append((page_number, tmp_image))
                ctx.check_deadline()

        if len(rendered) == 1:
            page_number, tmp_image = rendered[0]
            output = ctx.publish(
                tmp_image,
                f"{path.stem}-page-{page_number:04d}.{extension}",
                "image/png" if image_format == "png" else "image/jpeg",
                "image",
            )
            output_names = [output.name]
        else:
            zipped = True
            tmp_zip = ctx.new_temp(".zip")
            try:
                with zipfile.ZipFile(
                    tmp_zip,
                    "w",
                    compression=zipfile.ZIP_DEFLATED,
                    compresslevel=6,
                    allowZip64=True,
                ) as archive:
                    for page_number, tmp_image in rendered:
                        ctx.check_deadline()
                        archive.write(tmp_image, arcname=f"page-{page_number:04d}.{extension}")
                output = ctx.publish(
                    tmp_zip,
                    f"{path.stem}-images.zip",
                    "application/zip",
                    "archive",
                )
            except Exception:
                ctx.discard_temp(tmp_zip)
                raise
            output_names = [f"page-{page_number:04d}.{extension}" for page_number, _tmp in rendered]
        details = {
            "dpi": dpi,
            "format": image_format,
            "pages": selected,
            "rendered_page_count": len(rendered),
            "zipped": zipped,
            "files": output_names,
        }
        return ToolOutcome(outputs=[output], details=details)
    finally:
        for _page_number, tmp_image in rendered:
            ctx.discard_temp(tmp_image)


# ---------------------------------------------------------------------------
# pdf.rotate
# ---------------------------------------------------------------------------


def pdf_rotate(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Rotate selected pages clockwise by 90, 180, or 270 degrees."""
    path = _input_path(ctx, 0)
    degrees = int_param(params, "degrees", required=True, minimum=90, maximum=270)
    assert degrees is not None
    if degrees not in (90, 180, 270):
        raise WorkerError(
            INVALID_INPUT,
            "پارامتر «degrees» باید یکی از مقادیر 90، 180 یا 270 باشد.",
            {"param": "degrees", "allowed": [90, 180, 270]},
        )
    with _open_unlocked_pdf(ctx, 0) as doc:
        selected = _selected_pages(ctx, doc, params)
        rotations_after: dict[str, int] = {}
        for page_number in selected:
            ctx.check_deadline()
            page = doc[page_number - 1]
            page.set_rotation((int(page.rotation) + degrees) % 360)
            rotations_after[str(page_number)] = int(page.rotation)
        tmp = _save_tmp(ctx, doc)
    try:
        output = ctx.publish(tmp, f"{path.stem}-rotated.pdf", _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp)
        raise
    details = {
        "degrees_clockwise": degrees,
        "pages": selected,
        "rotations_after": rotations_after,
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# pdf.watermark_text
# ---------------------------------------------------------------------------


def pdf_watermark_text(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Overlay a centered, rotated, semi-transparent text watermark on every page."""
    path = _input_path(ctx, 0)
    text = str_param(params, "text", required=True, allow_empty=False, max_length=1000)
    assert text is not None
    opacity = number_param(params, "opacity", 0.25, minimum=0.01, maximum=1.0)
    assert opacity is not None
    font_size = number_param(params, "font_size", 48.0, minimum=6.0, maximum=500.0)
    assert font_size is not None
    rotation = number_param(params, "rotation", 45.0, minimum=-360.0, maximum=360.0)
    assert rotation is not None
    font_path = str_param(params, "font_path", None, allow_empty=False)

    render_scale = 2.0
    last_meta: dict[str, Any] = {}
    with _open_unlocked_pdf(ctx, 0) as doc:
        cache: dict[tuple[float, float], tuple[bytes, float, float]] = {}
        for page in doc:
            ctx.check_deadline()
            key = (round(float(page.rect.width), 2), round(float(page.rect.height), 2))
            if key not in cache:
                max_width = max(32, int(page.rect.width * 0.85 * render_scale))
                max_height = max(32, int(page.rect.height * 0.55 * render_scale))
                layer, meta = render_text_layer(
                    text,
                    font_size=max(6.0, font_size * render_scale),
                    color=(128, 128, 128),
                    opacity=int(round(opacity * 255)),
                    max_width=max_width,
                    max_height=max_height,
                    font_path=font_path,
                )
                last_meta = meta
                angle = rotation % 360.0
                if abs(angle) > 1e-9:
                    layer = layer.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
                buffer = io.BytesIO()
                layer.save(buffer, format="PNG", optimize=False)
                cache[key] = (buffer.getvalue(), layer.width / render_scale, layer.height / render_scale)
            png_bytes, width_pt, height_pt = cache[key]
            fit = min(
                1.0,
                float(page.rect.width) * 0.95 / max(width_pt, 1e-6),
                float(page.rect.height) * 0.95 / max(height_pt, 1e-6),
            )
            draw_width = width_pt * fit
            draw_height = height_pt * fit
            x0 = float(page.rect.x0) + (float(page.rect.width) - draw_width) / 2.0
            y0 = float(page.rect.y0) + (float(page.rect.height) - draw_height) / 2.0
            page.insert_image(
                pymupdf.Rect(x0, y0, x0 + draw_width, y0 + draw_height),
                stream=png_bytes,
                overlay=True,
                keep_proportion=True,
            )
        page_total = int(doc.page_count)
        tmp = _save_tmp(ctx, doc)

    try:
        output = ctx.publish(tmp, f"{path.stem}-watermarked.pdf", _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp)
        raise
    details = {
        "text_length": len(text),
        "opacity": opacity,
        "font_size": font_size,
        "rotation": rotation,
        "pages": page_total,
        "font_source": last_meta.get("font_source"),
        "raqm": last_meta.get("raqm"),
        "shaping_fallback": last_meta.get("shaping_fallback"),
        "font_limited": last_meta.get("font_limited"),
        "rendered_font_px": last_meta.get("font_size_px"),
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# pdf.encrypt and pdf.decrypt
# ---------------------------------------------------------------------------


def pdf_encrypt(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Encrypt a PDF with AES-256 using a user password and optional owner password."""
    from pypdf import PdfReader, PdfWriter

    path = _input_path(ctx, 0)
    _check_pdf_header(ctx, 0)
    user_password = str_param(params, "user_password", required=True, allow_empty=False, max_length=1024)
    assert user_password is not None
    owner_password = str_param(params, "owner_password", None, allow_empty=False, max_length=1024)
    effective_owner = owner_password if owner_password is not None else user_password

    try:
        reader = PdfReader(str(path), strict=False)
    except Exception as exc:
        raise WorkerError(INVALID_INPUT, "فایل PDF معتبر نیست یا خراب است.", {"file_name": path.name}) from exc
    if reader.is_encrypted:
        raise WorkerError(
            PASSWORD_REQUIRED,
            "این فایل PDF از قبل رمز دارد؛ برای رمزگذاری دوباره ابتدا آن را باز کنید.",
            {"file_name": path.name},
        )
    try:
        page_count = len(reader.pages)
    except Exception as exc:
        raise WorkerError(INVALID_INPUT, "صفحات PDF قابل خواندن نیست.", {"file_name": path.name}) from exc
    _validate_page_count(ctx, page_count)

    writer = PdfWriter()
    try:
        for page in reader.pages:
            ctx.check_deadline()
            writer.add_page(page)
        try:
            raw_metadata = reader.metadata or {}
            metadata = {str(key): str(value) for key, value in raw_metadata.items() if value is not None}
            if metadata:
                writer.add_metadata(metadata)
        except Exception:
            pass
        writer.encrypt(
            user_password=user_password,
            owner_password=effective_owner,
            algorithm="AES-256",
        )
    except WorkerError:
        raise
    except Exception as exc:
        raise WorkerError(
            PROCESSING_FAILED,
            "رمزگذاری PDF ممکن نشد.",
            {"error_type": type(exc).__name__},
        ) from exc

    tmp = ctx.new_temp(".pdf")
    try:
        with open(tmp, "wb") as handle:
            writer.write(handle)
            handle.flush()
        output = ctx.publish(tmp, f"{path.stem}-encrypted.pdf", _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "algorithm": "AES-256",
        "user_password_set": True,
        "owner_password_set": True,
        "owner_password_distinct": owner_password is not None and owner_password != user_password,
        "page_count": page_count,
    }
    return ToolOutcome(outputs=[output], details=details)


def pdf_decrypt(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Remove password protection from a PDF, reporting missing or wrong passwords."""
    path = _input_path(ctx, 0)
    with _open_raw_pdf(ctx, 0) as doc:
        if not doc.is_encrypted:
            raise WorkerError(
                NO_IMPROVEMENT,
                "این فایل PDF رمزگذاری نشده است؛ به رمزگشایی نیازی ندارد.",
                {"file_name": path.name},
            )
        needs_password = bool(doc.needs_pass)
        password_value = params.get("password")
        if needs_password:
            if "password" not in params or password_value is None:
                raise WorkerError(
                    PASSWORD_REQUIRED,
                    "این فایل PDF رمز دارد؛ لطفاً رمز را وارد کنید.",
                    {"file_name": path.name},
                )
            if not isinstance(password_value, str):
                raise WorkerError(
                    INVALID_INPUT,
                    "پارامتر «password» باید رشته متنی باشد.",
                    {"param": "password"},
                )
            if doc.authenticate(password_value) == 0:
                raise WorkerError(
                    WRONG_PASSWORD,
                    "رمز واردشده برای این PDF درست نیست.",
                    {"file_name": path.name},
                )
        elif password_value is not None and not isinstance(password_value, str):
            raise WorkerError(
                INVALID_INPUT,
                "پارامتر «password» باید رشته متنی باشد.",
                {"param": "password"},
            )

        _validate_page_count(ctx, int(doc.page_count))
        tmp = ctx.new_temp(".pdf")
        try:
            doc.save(
                str(tmp),
                garbage=4,
                deflate=True,
                deflate_images=True,
                deflate_fonts=True,
                encryption=pymupdf.PDF_ENCRYPT_NONE,
            )
        except Exception as exc:
            ctx.discard_temp(tmp)
            raise WorkerError(
                PROCESSING_FAILED,
                "ذخیره نسخه رمزگشایی‌شده PDF ممکن نشد.",
                {"error_type": type(exc).__name__},
            ) from exc
        page_count = int(doc.page_count)

    try:
        output = ctx.publish(tmp, f"{path.stem}-decrypted.pdf", _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp)
        raise
    details = {
        "encrypted_input": True,
        "password_was_required": needs_password,
        "page_count": page_count,
        "encryption_removed": True,
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# pdf.remove_metadata
# ---------------------------------------------------------------------------


def pdf_remove_metadata(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Remove standard document metadata and XMP XML metadata from a PDF."""
    path = _input_path(ctx, 0)
    with _open_unlocked_pdf(ctx, 0) as doc:
        try:
            metadata_before = doc.metadata or {}
        except Exception:
            metadata_before = {}
        removed_fields = sorted(
            str(key) for key, value in metadata_before.items() if value is not None and str(value) != ""
        )
        try:
            xmp_before = doc.get_xml_metadata() or ""
        except Exception:
            xmp_before = ""
        had_xmp = bool(xmp_before.strip())
        try:
            doc.set_metadata({})
            doc.del_xml_metadata()
        except Exception as exc:
            raise WorkerError(
                PROCESSING_FAILED,
                "حذف متادیتای PDF ممکن نشد.",
                {"error_type": type(exc).__name__},
            ) from exc
        page_count = int(doc.page_count)
        tmp = _save_tmp(ctx, doc)

    try:
        output = ctx.publish(tmp, f"{path.stem}-clean.pdf", _PDF_MIME, "pdf")
    except Exception:
        ctx.discard_temp(tmp)
        raise
    details = {
        "removed_fields": removed_fields,
        "had_xmp_metadata": had_xmp,
        "page_count": page_count,
        "xmp_metadata_cleared": True,
    }
    return ToolOutcome(outputs=[output], details=details)
