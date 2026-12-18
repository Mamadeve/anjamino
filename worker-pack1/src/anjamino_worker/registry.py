"""Tool registry and the job execution entry point."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable

from .contracts import (
    JobContext,
    OutputFile,
    ToolOutcome,
    build_error_result,
    build_success_result,
    parse_job,
)
from .errors import (
    INVALID_INPUT,
    LIMIT_EXCEEDED,
    PROCESSING_FAILED,
    UNSUPPORTED_FORMAT,
    WorkerError,
)
from .safety import time_limit_guard
from .tools import data, design, files, images, media, media_wave4, pdf, pdf_wave3, qr, wave8, waves567

Handler = Callable[[JobContext, dict[str, Any]], ToolOutcome]


@dataclass(frozen=True)
class ToolSpec:
    """Registration record for one stable tool ID."""

    tool_id: str
    handler: Handler
    min_inputs: int
    max_inputs: int | None


def _spec(tool_id: str, handler: Handler, min_inputs: int, max_inputs: int | None) -> tuple[str, ToolSpec]:
    return tool_id, ToolSpec(tool_id=tool_id, handler=handler, min_inputs=min_inputs, max_inputs=max_inputs)


TOOLS: dict[str, ToolSpec] = dict(
    [
        # Image
        _spec("image.inspect", images.image_inspect, 1, 1),
        _spec("image.compress", images.image_compress, 1, 1),
        _spec("image.convert", images.image_convert, 1, 1),
        _spec("image.resize", images.image_resize, 1, 1),
        _spec("image.transform", images.image_transform, 1, 1),
        _spec("image.strip_metadata", images.image_strip_metadata, 1, 1),
        _spec("image.watermark_text", images.image_watermark_text, 1, 1),
        # PDF
        _spec("pdf.inspect", pdf.pdf_inspect, 1, 1),
        _spec("pdf.compress", pdf.pdf_compress, 1, 1),
        _spec("pdf.merge", pdf.pdf_merge, 2, None),
        _spec("pdf.split", pdf.pdf_split, 1, 1),
        _spec("pdf.extract_text", pdf.pdf_extract_text, 1, 1),
        _spec("pdf.to_images", pdf.pdf_to_images, 1, 1),
        _spec("pdf.rotate", pdf.pdf_rotate, 1, 1),
        _spec("pdf.watermark_text", pdf.pdf_watermark_text, 1, 1),
        _spec("pdf.encrypt", pdf.pdf_encrypt, 1, 1),
        _spec("pdf.decrypt", pdf.pdf_decrypt, 1, 1),
        _spec("pdf.remove_metadata", pdf.pdf_remove_metadata, 1, 1),
        # Files and archives
        _spec("file.inspect", files.file_inspect, 1, 1),
        _spec("file.hash", files.file_hash, 1, 1),
        _spec("file.zip_create", files.file_zip_create, 1, None),
        _spec("file.zip_list", files.file_zip_list, 1, 1),
        _spec("file.zip_extract", files.file_zip_extract, 1, 1),
        _spec("file.rename", files.file_rename, 1, 1),
        # QR
        _spec("qr.generate", qr.qr_generate, 0, 1),
        _spec("qr.scan", qr.qr_scan, 1, 1),
        # Video / audio (ffmpeg)
        _spec("video.compress", media.video_compress, 1, 1),
        _spec("video.convert", media.video_convert, 1, 1),
        _spec("video.trim", media.video_trim, 1, 1),
        _spec("video.extract_audio", media.video_extract_audio, 1, 1),
        _spec("video.gif", media.video_gif, 1, 1),
        _spec("audio.convert", media.audio_convert, 1, 1),
        _spec("audio.trim", media.audio_trim, 1, 1),
        _spec("audio.normalize", media.audio_normalize, 1, 1),
        _spec("data.clean", data.data_clean, 1, 1),
        _spec("data.convert", data.data_convert, 1, 1),
        _spec("data.chart", data.data_chart, 1, 1),
        # Wave 2 image/design
        _spec("image.effects", design.image_effects, 1, 1),
        _spec("image.border_frame", design.image_border_frame, 1, 1),
        _spec("image.split_grid", design.image_split_grid, 1, 1),
        _spec("image.combine", design.image_combine, 1, None),
        _spec("image.compare", design.image_compare, 1, 2),
        _spec("image.palette", design.image_palette, 1, 1),
        _spec("image.ascii", design.image_ascii, 1, 1),
        _spec("image.color_blindness", design.image_color_blindness, 1, 1),
        _spec("image.background_remove", design.image_background_remove, 1, 1),
        _spec("image.meme_caption", design.image_meme_caption, 1, 1),
        _spec("image.favicon_icons", design.image_favicon_icons, 1, 1),
        _spec("image.placeholder", design.image_placeholder, 0, 1),
        _spec("image.mockup", design.image_mockup, 1, 1),
        _spec("social.resize", design.social_resize, 1, 1),
        _spec("design.svg", design.design_svg, 1, 1),
        # Wave 3 PDF
        _spec("pdf.organize", pdf_wave3.pdf_organize, 1, 1),
        _spec("pdf.page_numbers", pdf_wave3.pdf_page_numbers, 1, 1),
        _spec("pdf.header_footer", pdf_wave3.pdf_header_footer, 1, 1),
        _spec("pdf.add_date", pdf_wave3.pdf_add_date, 1, 1),
        _spec("pdf.bates", pdf_wave3.pdf_bates, 1, 1),
        _spec("pdf.n_up", pdf_wave3.pdf_n_up, 1, 1),
        _spec("pdf.booklet", pdf_wave3.pdf_booklet, 1, 1),
        _spec("pdf.crop_margins", pdf_wave3.pdf_crop_margins, 1, 1),
        _spec("pdf.flatten", pdf_wave3.pdf_flatten, 1, 1),
        _spec("pdf.redact", pdf_wave3.pdf_redact, 1, 1),
        _spec("pdf.compare", pdf_wave3.pdf_compare, 1, 2),
        _spec("pdf.inspect_plus", pdf_wave3.pdf_inspect_plus, 1, 1),
        _spec("pdf.from_images", pdf_wave3.pdf_from_images, 1, None),
        _spec("pdf.from_text", pdf_wave3.pdf_from_text, 0, 1),
        _spec("pdf.office_to_pdf", pdf_wave3.pdf_office_to_pdf, 1, 1),
        _spec("pdf.to_html", pdf_wave3.pdf_to_html, 1, 1),
        _spec("pdf.interleave", pdf_wave3.pdf_interleave, 1, 2),
        _spec("pdf.restrict", pdf_wave3.pdf_restrict, 1, 1),
        _spec("pdf.change_password", pdf_wave3.pdf_change_password, 1, 1),
        # Wave 4 media + two-file
        _spec("video.crop", media_wave4.video_crop, 1, 1),
        _spec("video.resize", media_wave4.video_resize, 1, 1),
        _spec("video.mute", media_wave4.video_mute, 1, 1),
        _spec("video.rotate", media_wave4.video_rotate, 1, 1),
        _spec("video.speed", media_wave4.video_speed, 1, 1),
        _spec("video.frames", media_wave4.video_frames, 1, 1),
        _spec("video.inspect", media_wave4.video_inspect, 1, 1),
        _spec("audio.inspect", media_wave4.audio_inspect, 1, 1),
        _spec("audio.waveform", media_wave4.audio_waveform, 1, 1),
        _spec("audio.spectrogram", media_wave4.audio_spectrogram, 1, 1),
        _spec("audio.volume_fade", media_wave4.audio_volume_fade, 1, 1),
        _spec("audio.speed", media_wave4.audio_speed, 1, 1),
        _spec("audio.reverse", media_wave4.audio_reverse, 1, 1),
        _spec("audio.remove_silence", media_wave4.audio_remove_silence, 1, 1),
        _spec("audio.mono", media_wave4.audio_mono, 1, 1),
        _spec("audio.join", media_wave4.audio_join, 1, 10),
        _spec("audio.synth", media_wave4.audio_synth, 0, 1),
        _spec("gif.frames", media_wave4.gif_frames, 1, 1),
        _spec("file.compare", media_wave4.file_compare, 1, 2),
        # Waves 5-7 files/data/business/security
        _spec("file.zip_browse", waves567.file_zip_browse, 1, 1),
        _spec("file.duplicate_finder", waves567.file_duplicate_finder, 1, 1),
        _spec("file.hex_view", waves567.file_hex_view, 1, 1),
        _spec("file.batch_rename_zip", waves567.file_batch_rename_zip, 1, 1),
        _spec("data.analyze", waves567.data_analyze, 1, 1),
        _spec("data.transform", waves567.data_transform, 1, 1),
        _spec("data.json_tools", waves567.data_json_tools, 0, 2),
        _spec("business.documents", waves567.business_documents, 0, 1),
        _spec("security.text_redact", waves567.security_text_redact, 0, 1),
        _spec("qr.wifi_vcard", waves567.qr_wifi_vcard, 0, 1),
        _spec("barcode.generate", waves567.barcode_generate, 0, 1),
        _spec("image.contact_sheet", waves567.image_contact_sheet, 1, 24),
        _spec("code.to_image", waves567.code_to_image, 0, 1),
        # Wave 8 closing pending rows
        _spec("image.redact", wave8.image_redact, 1, 1),
        _spec("image.watermark_remove", wave8.image_watermark_remove, 1, 1),
        _spec("image.sprite_sheet", wave8.image_sprite_sheet, 1, 1),
        _spec("pdf.sign", wave8.pdf_sign, 1, 1),
        _spec("pdf.watermark_remove", wave8.pdf_watermark_remove, 1, 1),
        _spec("pdf.extract_images", wave8.pdf_extract_images, 1, 1),
        _spec("pdf.presentation", wave8.pdf_presentation, 1, 1),
        _spec("design.font_inspect", wave8.design_font_inspect, 1, 1),
        _spec("design.noise_texture", wave8.design_noise_texture, 0, 1),
        _spec("design.pattern_image", wave8.design_pattern_image, 0, 1),
    ]
)


def get_registry() -> dict[str, ToolSpec]:
    """Return a copy of the tool ID to specification mapping."""
    return dict(TOOLS)


def _validate_input_count(spec: ToolSpec, count: int) -> None:
    if count < spec.min_inputs:
        raise WorkerError(
            INVALID_INPUT,
            f"این ابزار دست‌کم {spec.min_inputs} فایل ورودی لازم دارد.",
            {"tool_id": spec.tool_id, "min_inputs": spec.min_inputs, "received": count},
        )
    if spec.max_inputs is not None and count > spec.max_inputs:
        raise WorkerError(
            INVALID_INPUT,
            f"این ابزار حداکثر {spec.max_inputs} فایل ورودی می‌پذیرد.",
            {"tool_id": spec.tool_id, "max_inputs": spec.max_inputs, "received": count},
        )


def _validate_outcome(ctx: JobContext, outcome: ToolOutcome) -> None:
    if not isinstance(outcome, ToolOutcome):
        raise WorkerError(PROCESSING_FAILED, "خروجی ابزار ساختار معتبر ندارد.")
    seen_paths: set[str] = set()
    for output in outcome.outputs:
        if not isinstance(output, OutputFile):
            raise WorkerError(PROCESSING_FAILED, "یکی از خروجی‌های ابزار ساختار معتبر ندارد.")
        if output.path in seen_paths:
            raise WorkerError(PROCESSING_FAILED, "نام خروجی تکراری است.", {"path": output.path})
        seen_paths.add(output.path)
        absolute = (ctx.out_dir / output.path).resolve()
        try:
            absolute.relative_to(ctx.out_dir)
        except ValueError as exc:
            raise WorkerError(PROCESSING_FAILED, "خروجی خارج از پوشه مجاز ساخته شد.") from exc
        if not absolute.is_file():
            raise WorkerError(PROCESSING_FAILED, "فایل خروجی ساخته نشد.", {"path": output.path})
        actual_size = absolute.stat().st_size
        if actual_size != output.size_bytes or actual_size < 0:
            raise WorkerError(PROCESSING_FAILED, "حجم خروجی با گزارش مطابقت ندارد.", {"path": output.path})


def execute_job_payload(payload: Any, out_dir: str | Path) -> dict[str, Any]:
    """Execute one decoded job payload and return a contract result dictionary.

    Expected failures become stable error results. Unexpected exceptions become
    ``PROCESSING_FAILED``. No traceback is ever returned.
    """
    raw_job_id = payload.get("job_id") if isinstance(payload, dict) else None
    result_job_id: int | None = (
        raw_job_id if isinstance(raw_job_id, int) and not isinstance(raw_job_id, bool) and raw_job_id >= 0 else None
    )
    raw_tool_id = payload.get("tool_id") if isinstance(payload, dict) else None
    result_tool_id = raw_tool_id if isinstance(raw_tool_id, str) else ""

    out_path = Path(out_dir).expanduser().resolve()
    try:
        out_path.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        return build_error_result(
            result_job_id,
            result_tool_id,
            WorkerError(
                PROCESSING_FAILED,
                "ساخت پوشه خروجی ممکن نشد.",
                {"error_type": type(exc).__name__},
            ),
        )

    ctx: JobContext | None = None
    try:
        job = parse_job(payload)
        result_job_id = job.job_id
        result_tool_id = job.tool_id
        spec = TOOLS.get(job.tool_id)
        if spec is None:
            raise WorkerError(
                UNSUPPORTED_FORMAT,
                "این ابزار پشتیبانی نمی‌شود.",
                {"tool_id": job.tool_id},
            )
        _validate_input_count(spec, len(job.input_paths))
        ctx = JobContext(job, out_path)
        with time_limit_guard(job.limits.timeout_seconds):
            ctx.check_deadline()
            outcome = spec.handler(ctx, job.params)
            ctx.check_deadline()
        _validate_outcome(ctx, outcome)
        return build_success_result(job.job_id, job.tool_id, outcome, ctx.input_bytes)
    except WorkerError as exc:
        if ctx is not None:
            ctx.rollback_outputs()
        return build_error_result(result_job_id, result_tool_id, exc)
    except MemoryError:
        if ctx is not None:
            ctx.rollback_outputs()
        return build_error_result(
            result_job_id,
            result_tool_id,
            WorkerError(
                LIMIT_EXCEEDED,
                "حافظه کافی برای پردازش این فایل موجود نیست.",
                {},
            ),
        )
    except Exception as exc:  # Defensive boundary: no traceback in result.json.
        if ctx is not None:
            ctx.rollback_outputs()
        return build_error_result(
            result_job_id,
            result_tool_id,
            WorkerError(
                PROCESSING_FAILED,
                "پردازش فایل با خطای پیش‌بینی‌نشده روبه‌رو شد.",
                {"error_type": type(exc).__name__},
            ),
        )
    finally:
        if ctx is not None:
            ctx.cleanup()
