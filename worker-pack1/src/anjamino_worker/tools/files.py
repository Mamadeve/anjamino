"""File inspection, hashing, safe ZIP handling, and renaming tools."""

from __future__ import annotations

import stat
import zipfile
from pathlib import Path
from typing import Any

from ..contracts import JobContext, ToolOutcome
from ..errors import (
    INVALID_INPUT,
    LIMIT_EXCEEDED,
    UNSUPPORTED_FORMAT,
    WorkerError,
)
from ..safety import (
    hash_file_streaming,
    int_param,
    safe_archive_parts,
    sanitize_filename,
    sha256_file,
    str_param,
)

_HASH_ALGORITHMS = ("md5", "sha1", "sha256", "sha512")
_MAX_TEXT_SNIFF = 8192


def _kind_for_mime(mime: str) -> str:
    if mime.startswith("image/"):
        return "image"
    if mime == "application/pdf":
        return "pdf"
    if mime in ("application/zip", "application/x-7z-compressed", "application/vnd.rar", "application/gzip"):
        return "archive"
    if mime.startswith("text/") or mime in ("application/json", "application/xml", "image/svg+xml"):
        return "text"
    return "file"


def _zip_variant(path: Path) -> tuple[str, str]:
    """Inspect ZIP member names to distinguish common ZIP-based document formats."""
    try:
        with zipfile.ZipFile(path, "r") as archive:
            names = {name.replace("\\", "/").lower() for name in archive.namelist()}
            if any(name == "mimetype" for name in names):
                try:
                    with archive.open("mimetype") as member:
                        mimetype = member.read(128).decode("ascii", errors="ignore").strip().lower()
                    if mimetype == "application/epub+zip":
                        return "application/epub+zip", "EPUB document (ZIP container)"
                    if mimetype == "application/vnd.oasis.opendocument.text":
                        return "application/vnd.oasis.opendocument.text", "OpenDocument text (ZIP container)"
                    if mimetype == "application/vnd.oasis.opendocument.spreadsheet":
                        return "application/vnd.oasis.opendocument.spreadsheet", "OpenDocument spreadsheet (ZIP container)"
                    if mimetype == "application/vnd.oasis.opendocument.presentation":
                        return "application/vnd.oasis.opendocument.presentation", "OpenDocument presentation (ZIP container)"
                except (KeyError, OSError, RuntimeError):
                    pass
            if "[content_types].xml" in names:
                if any(name.startswith("word/") for name in names):
                    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Microsoft Word document"
                if any(name.startswith("xl/") for name in names):
                    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Microsoft Excel workbook"
                if any(name.startswith("ppt/") for name in names):
                    return "application/vnd.openxmlformats-officedocument.presentationml.presentation", "Microsoft PowerPoint presentation"
            if "meta-inf/manifest.mf" in names:
                return "application/java-archive", "Java archive"
    except (zipfile.BadZipFile, OSError, ValueError):
        return "application/zip", "ZIP archive (damaged or unreadable)"
    return "application/zip", "ZIP archive"


def _is_mostly_text(sample: bytes) -> bool:
    if not sample:
        return False
    if sample.startswith((b"\xff\xfe", b"\xfe\xff")):
        try:
            text = sample.decode("utf-16", errors="strict")
        except UnicodeDecodeError:
            return False
    else:
        if b"\x00" in sample:
            return False
        try:
            text = sample.decode("utf-8", errors="strict")
        except UnicodeDecodeError:
            return False
    if not text:
        return False
    bad = sum(1 for char in text if ord(char) < 32 and char not in "\n\r\t\f\b")
    return bad / len(text) < 0.02


def detect_file_type(path: Path) -> tuple[str, str]:
    """Detect a file's MIME type from magic bytes and content, not its extension."""
    with open(path, "rb") as handle:
        head = handle.read(_MAX_TEXT_SNIFF)
    if not head:
        return "application/x-empty", "Empty file"

    if head.startswith(b"%PDF-"):
        return "application/pdf", "PDF document"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", "PNG image"
    if head.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", "JPEG image"
    if head.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif", "GIF image"
    if head.startswith(b"BM") and len(head) >= 14:
        return "image/bmp", "BMP image"
    if head.startswith((b"II*\x00", b"MM\x00*")):
        return "image/tiff", "TIFF image"
    if len(head) >= 12 and head[:4] == b"RIFF":
        riff_type = head[8:12]
        if riff_type == b"WEBP":
            return "image/webp", "WebP image"
        if riff_type == b"WAVE":
            return "audio/wav", "WAV audio"
        if riff_type == b"AVI ":
            return "video/x-msvideo", "AVI video"
    if head.startswith((b"PK\x03\x04", b"PK\x05\x06", b"PK\x07\x08")):
        return _zip_variant(path)
    if head.startswith(b"7z\xbc\xaf\x27\x1c"):
        return "application/x-7z-compressed", "7-Zip archive"
    if head.startswith((b"Rar!\x1a\x07\x00", b"Rar!\x1a\x07\x01\x00")):
        return "application/vnd.rar", "RAR archive"
    if head.startswith(b"\x1f\x8b"):
        return "application/gzip", "Gzip-compressed data"
    if head.startswith(b"BZh"):
        return "application/x-bzip2", "Bzip2-compressed data"
    if head.startswith(b"\xfd7zXZ\x00"):
        return "application/x-xz", "XZ-compressed data"
    if head.startswith(b"fLaC"):
        return "audio/flac", "FLAC audio"
    if head.startswith(b"OggS"):
        return "application/ogg", "Ogg container"
    if head.startswith(b"SQLite format 3\x00"):
        return "application/vnd.sqlite3", "SQLite database"
    if head.startswith(b"\x7fELF"):
        return "application/x-elf", "ELF executable"
    if head.startswith(b"ID3") or (len(head) >= 2 and head[0] == 0xFF and (head[1] & 0xE0) == 0xE0):
        return "audio/mpeg", "MP3 audio"
    if len(head) >= 12 and head[4:8] == b"ftyp":
        brand = head[8:12].lower()
        if brand in (b"avif", b"avis"):
            return "image/avif", "AVIF image"
        if brand in (b"heic", b"heix", b"hevc", b"mif1", b"msf1"):
            return "image/heic", "HEIC image"
        if brand == b"qt  ":
            return "video/quicktime", "QuickTime video"
        return "video/mp4", "MP4/ISO base media file"

    if _is_mostly_text(head):
        stripped = head.lstrip()
        lowered = stripped[:512].lower()
        if stripped.startswith(b"<svg") or (stripped.startswith(b"<?xml") and b"<svg" in lowered):
            return "image/svg+xml", "SVG image"
        return "text/plain", "UTF-8 text"
    return "application/octet-stream", "Binary data"


# ---------------------------------------------------------------------------
# file.inspect and file.hash
# ---------------------------------------------------------------------------


def file_inspect(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Inspect real file type by magic bytes; return size, extension, MIME, SHA-256."""
    ctx.check_deadline()
    path = ctx.input_paths[0]
    size = path.stat().st_size
    detected_mime, detected_type = detect_file_type(path)
    digest = sha256_file(path, ctx=ctx)
    extension = path.suffix[1:].lower() if path.suffix.startswith(".") else path.suffix.lower()
    details: dict[str, Any] = {
        "file_name": path.name,
        "size_bytes": size,
        "extension": extension,
        "detected_mime": detected_mime,
        "detected_type": detected_type,
        "sha256": digest,
    }
    output = ctx.write_json(f"{path.stem}-info.json", details)
    return ToolOutcome(outputs=[output], details=details)


def file_hash(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Hash a file with a requested subset of md5, sha1, sha256, and sha512."""
    ctx.check_deadline()
    path = ctx.input_paths[0]
    raw_algorithms = params.get("algorithms", list(_HASH_ALGORITHMS))
    if not isinstance(raw_algorithms, list) or not raw_algorithms:
        raise WorkerError(
            INVALID_INPUT,
            "پارامتر «algorithms» باید فهرستی غیرخالی از الگوریتم‌های هش باشد.",
            {"param": "algorithms", "allowed": list(_HASH_ALGORITHMS)},
        )
    algorithms: list[str] = []
    for index, item in enumerate(raw_algorithms):
        if not isinstance(item, str):
            raise WorkerError(
                INVALID_INPUT,
                "نام الگوریتم هش باید رشته متنی باشد.",
                {"param": f"algorithms[{index}]"},
            )
        algorithm = item.strip().lower()
        if algorithm not in _HASH_ALGORITHMS:
            raise WorkerError(
                INVALID_INPUT,
                "الگوریتم هش درخواستی پشتیبانی نمی‌شود.",
                {"algorithm": item, "allowed": list(_HASH_ALGORITHMS)},
            )
        if algorithm not in algorithms:
            algorithms.append(algorithm)

    size = path.stat().st_size
    hashes = hash_file_streaming(path, algorithms, ctx=ctx)
    lines = [f"file: {path.name}", f"size_bytes: {size}", ""]
    lines.extend(f"{algorithm}: {hashes[algorithm]}" for algorithm in algorithms)
    output = ctx.write_text(f"{path.stem}-hashes.txt", "\n".join(lines) + "\n")
    details = {
        "file_name": path.name,
        "size_bytes": size,
        "algorithms": algorithms,
        "hashes": hashes,
    }
    return ToolOutcome(outputs=[output], details=details)


# ---------------------------------------------------------------------------
# ZIP tools
# ---------------------------------------------------------------------------


def _archive_member_mode(info: zipfile.ZipInfo) -> int:
    return (info.external_attr >> 16) & 0xFFFF


def file_zip_create(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Create a ZIP archive from all inputs, preserving input order."""
    ctx.check_deadline()
    level = int_param(params, "compression_level", 6, minimum=0, maximum=9)
    assert level is not None
    inputs = ctx.input_paths
    tmp = ctx.new_temp(".zip")
    used_names: set[str] = set()
    entries: list[dict[str, Any]] = []
    total_input = 0
    try:
        with zipfile.ZipFile(
            tmp,
            "w",
            compression=zipfile.ZIP_DEFLATED,
            compresslevel=level,
            allowZip64=True,
        ) as archive:
            for source in inputs:
                ctx.check_deadline()
                base = sanitize_filename(source.name, fallback="file")
                stem = Path(base).stem or "file"
                suffix = Path(base).suffix
                arcname = base
                counter = 1
                while arcname.casefold() in used_names:
                    arcname = f"{stem}-{counter}{suffix}"
                    counter += 1
                used_names.add(arcname.casefold())
                archive.write(source, arcname=arcname)
                size = source.stat().st_size
                total_input += size
                entries.append({"name": arcname, "size_bytes": size})
        output = ctx.publish(
            tmp,
            f"{inputs[0].stem}-archive.zip",
            "application/zip",
            "archive",
        )
    except Exception:
        ctx.discard_temp(tmp)
        raise

    details = {
        "entries": entries,
        "input_count": len(inputs),
        "compression": "deflate",
        "compression_level": level,
        "total_input_bytes": total_input,
        "archive_bytes": output.size_bytes,
    }
    return ToolOutcome(outputs=[output], details=details)


def file_zip_list(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """List ZIP entries with sizes, compressed sizes, and totals."""
    ctx.check_deadline()
    path = ctx.input_paths[0]
    try:
        with zipfile.ZipFile(path, "r") as archive:
            infos = archive.infolist()
    except (zipfile.BadZipFile, OSError, ValueError) as exc:
        raise WorkerError(INVALID_INPUT, "فایل ZIP معتبر نیست یا خراب است.", {"file_name": path.name}) from exc

    if len(infos) > ctx.limits.max_archive_files:
        raise WorkerError(
            LIMIT_EXCEEDED,
            "تعداد اعضای ZIP از حد مجاز بیشتر است.",
            {"max_archive_files": ctx.limits.max_archive_files, "entry_count": len(infos)},
        )

    entries: list[dict[str, Any]] = []
    for info in infos:
        ctx.check_deadline()
        entries.append(
            {
                "name": info.filename,
                "size_bytes": int(info.file_size),
                "compressed_bytes": int(info.compress_size),
                "is_dir": bool(info.is_dir()),
                "encrypted": bool(info.flag_bits & 0x1),
                "compression_method": int(info.compress_type),
            }
        )
    details: dict[str, Any] = {
        "archive_name": path.name,
        "entries": entries,
        "entry_count": len(entries),
        "file_count": sum(1 for entry in entries if not entry["is_dir"]),
        "directory_count": sum(1 for entry in entries if entry["is_dir"]),
        "total_uncompressed_bytes": sum(entry["size_bytes"] for entry in entries),
        "total_compressed_bytes": sum(entry["compressed_bytes"] for entry in entries),
    }
    output = ctx.write_json(f"{path.stem}-list.json", details)
    return ToolOutcome(outputs=[output], details=details)


def file_zip_extract(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Extract a ZIP safely into a new directory inside out-dir."""
    ctx.check_deadline()
    path = ctx.input_paths[0]
    max_files = ctx.limits.max_archive_files
    max_bytes = ctx.limits.max_extracted_bytes
    stage = ctx.new_temp(directory=True)
    final_dir: str | None = None
    try:
        try:
            archive_context = zipfile.ZipFile(path, "r")
        except (zipfile.BadZipFile, OSError, ValueError) as exc:
            raise WorkerError(INVALID_INPUT, "فایل ZIP معتبر نیست یا خراب است.", {"file_name": path.name}) from exc

        with archive_context as archive:
            plans: list[tuple[zipfile.ZipInfo, tuple[str, ...], bool]] = []
            seen_targets: set[tuple[str, ...]] = set()
            entry_count = 0
            file_count = 0
            directory_count = 0
            declared_total = 0

            for info in archive.infolist():
                ctx.check_deadline()
                entry_count += 1
                if entry_count > max_files:
                    raise WorkerError(
                        LIMIT_EXCEEDED,
                        "تعداد اعضای ZIP از حد مجاز بیشتر است.",
                        {"max_archive_files": max_files, "entry_count": entry_count},
                    )
                is_dir = bool(info.is_dir() or info.filename.endswith("/"))
                parts = safe_archive_parts(info.filename, is_dir=is_dir)
                entry_for_error = info.filename[:200]
                mode = _archive_member_mode(info)
                file_type = stat.S_IFMT(mode)
                if file_type == stat.S_IFLNK:
                    raise WorkerError(
                        INVALID_INPUT,
                        "پیوند نمادین (symlink) در ZIP مجاز نیست.",
                        {"entry": entry_for_error},
                    )
                if file_type not in (0, stat.S_IFREG, stat.S_IFDIR):
                    raise WorkerError(
                        INVALID_INPUT,
                        "فایل‌های خاص (دستگاه، FIFO یا سوکت) در ZIP مجاز نیستند.",
                        {"entry": entry_for_error},
                    )
                if not is_dir and file_type == stat.S_IFDIR:
                    is_dir = True
                if is_dir and file_type == stat.S_IFREG:
                    raise WorkerError(
                        INVALID_INPUT,
                        "نوع یکی از اعضای ZIP با نام آن هم‌خوانی ندارد.",
                        {"entry": entry_for_error},
                    )
                key = tuple(part.casefold() for part in parts)
                if key in seen_targets:
                    raise WorkerError(
                        INVALID_INPUT,
                        "نام تکراری یا متناقض در ZIP وجود دارد.",
                        {"entry": entry_for_error},
                    )
                seen_targets.add(key)
                if is_dir:
                    directory_count += 1
                    plans.append((info, parts, True))
                    continue

                if info.flag_bits & 0x1:
                    raise WorkerError(
                        UNSUPPORTED_FORMAT,
                        "استخراج ZIP رمزگذاری‌شده پشتیبانی نمی‌شود.",
                        {"entry": entry_for_error},
                    )
                file_count += 1
                if info.file_size < 0:
                    raise WorkerError(INVALID_INPUT, "حجم یکی از اعضای ZIP نامعتبر است.", {"entry": entry_for_error})
                declared_total += int(info.file_size)
                if declared_total > max_bytes:
                    raise WorkerError(
                        LIMIT_EXCEEDED,
                        "حجم استخراج‌شده از حد مجاز بیشتر است.",
                        {
                            "max_extracted_bytes": max_bytes,
                            "declared_bytes": declared_total,
                            "entry": entry_for_error,
                        },
                    )
                plans.append((info, parts, False))

            # Reject path conflicts where a regular file is also used as a directory.
            file_keys = {tuple(p.casefold() for p in parts) for _info, parts, is_dir in plans if not is_dir}
            for _info, parts, _is_dir in plans:
                key = tuple(part.casefold() for part in parts)
                if any(key[:length] in file_keys for length in range(1, len(key))):
                    raise WorkerError(
                        INVALID_INPUT,
                        "ساختار مسیرهای ZIP با هم تداخل دارد.",
                        {"entry": "/".join(parts)[:200]},
                    )

            extracted: list[tuple[tuple[str, ...], Path]] = []
            total_actual = 0
            for info, parts, is_dir in plans:
                ctx.check_deadline()
                relative = Path(*parts)
                destination = stage / relative
                if is_dir:
                    try:
                        destination.mkdir(parents=True, exist_ok=True)
                    except OSError as exc:
                        raise WorkerError(
                            INVALID_INPUT,
                            "ساخت پوشه‌های ZIP ممکن نشد.",
                            {"entry": info.filename[:200]},
                        ) from exc
                    continue
                try:
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    with archive.open(info, "r") as source, open(destination, "xb") as target:
                        while True:
                            ctx.check_deadline()
                            chunk = source.read(1024 * 1024)
                            if not chunk:
                                break
                            total_actual += len(chunk)
                            if total_actual > max_bytes:
                                raise WorkerError(
                                    LIMIT_EXCEEDED,
                                    "حجم استخراج‌شده از حد مجاز بیشتر است.",
                                    {"max_extracted_bytes": max_bytes, "extracted_bytes": total_actual},
                                )
                            target.write(chunk)
                        target.flush()
                except WorkerError:
                    raise
                except RuntimeError as exc:
                    if "encrypted" in str(exc).lower() or "password" in str(exc).lower():
                        raise WorkerError(
                            UNSUPPORTED_FORMAT,
                            "استخراج ZIP رمزگذاری‌شده پشتیبانی نمی‌شود.",
                            {"entry": info.filename[:200]},
                        ) from exc
                    raise WorkerError(
                        INVALID_INPUT,
                        "استخراج یکی از اعضای ZIP ممکن نشد.",
                        {"entry": info.filename[:200]},
                    ) from exc
                except (zipfile.BadZipFile, OSError, ValueError) as exc:
                    raise WorkerError(
                        INVALID_INPUT,
                        "داده یکی از اعضای ZIP خراب است.",
                        {"entry": info.filename[:200]},
                    ) from exc
                extracted.append((parts, destination))

            # Detect MIME types while files are still in the staging directory.
            mime_types = [detect_file_type(destination)[0] for _parts, destination in extracted]
            final_dir = ctx.publish_directory(stage, f"{path.stem}-extracted")
            outputs = []
            for (parts, _destination), mime in zip(extracted, mime_types):
                relative_output = Path(final_dir, *parts)
                outputs.append(ctx.register_existing(relative_output, mime, _kind_for_mime(mime)))

            details = {
                "archive_name": path.name,
                "output_directory": final_dir,
                "entry_count": entry_count,
                "file_count": file_count,
                "directory_count": directory_count,
                "extracted_bytes": total_actual,
                "max_extracted_bytes": max_bytes,
                "max_archive_files": max_files,
            }
            return ToolOutcome(outputs=outputs, details=details)
    except Exception:
        if final_dir is not None:
            import shutil

            shutil.rmtree(ctx.out_dir / final_dir, ignore_errors=True)
        ctx.discard_temp(stage)
        raise


# ---------------------------------------------------------------------------
# file.rename
# ---------------------------------------------------------------------------


def file_rename(ctx: JobContext, params: dict[str, Any]) -> ToolOutcome:
    """Copy an input to a new, sanitized, collision-free filename inside out-dir."""
    ctx.check_deadline()
    source = ctx.input_paths[0]
    requested_name = str_param(params, "new_name", required=True, allow_empty=False, max_length=500)
    assert requested_name is not None
    if not any(char.isalnum() for char in requested_name):
        raise WorkerError(INVALID_INPUT, "نام جدید فایل معتبر نیست.", {"param": "new_name"})
    sanitized = sanitize_filename(requested_name, fallback="renamed")
    mime, _description = detect_file_type(source)
    output = ctx.copy_input_to_preferred(
        source,
        sanitized,
        mime,
        _kind_for_mime(mime),
    )
    details = {
        "original_name": source.name,
        "requested_name": requested_name,
        "sanitized_name": sanitized,
        "output_name": output.name,
        "changed_by_sanitization": sanitized != requested_name,
        "renamed_by_collision_suffix": output.name != sanitized,
        "size_bytes": output.size_bytes,
    }
    return ToolOutcome(outputs=[output], details=details)
