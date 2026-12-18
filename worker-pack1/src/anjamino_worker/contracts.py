"""Job, result, and execution-context contracts for Anjamino workers."""

from __future__ import annotations

import json
import math
import os
import shutil
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Iterator

from .errors import INVALID_INPUT, LIMIT_EXCEEDED, WorkerError
from .safety import sanitize_filename

DEFAULT_MAX_INPUT_BYTES = 2 * 1024 * 1024 * 1024
DEFAULT_MAX_PIXELS = 100_000_000
DEFAULT_MAX_PDF_PAGES = 1000
DEFAULT_TIMEOUT_SECONDS = 900.0
DEFAULT_MAX_EXTRACTED_BYTES = 1024 * 1024 * 1024
DEFAULT_MAX_ARCHIVE_FILES = 10_000


@dataclass(frozen=True)
class LimitValues:
    """Validated processing limits for one job."""

    max_input_bytes: int = DEFAULT_MAX_INPUT_BYTES
    max_pixels: int = DEFAULT_MAX_PIXELS
    max_pdf_pages: int = DEFAULT_MAX_PDF_PAGES
    timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS
    max_extracted_bytes: int = DEFAULT_MAX_EXTRACTED_BYTES
    max_archive_files: int = DEFAULT_MAX_ARCHIVE_FILES


@dataclass(frozen=True)
class Job:
    """A validated job read from the gateway."""

    job_id: int
    tool_id: str
    input_paths: tuple[str, ...]
    params: dict[str, Any]
    limits: LimitValues


@dataclass(frozen=True)
class OutputFile:
    """One file produced inside the job output directory."""

    path: str
    name: str
    mime_type: str
    size_bytes: int
    kind: str

    def to_dict(self) -> dict[str, Any]:
        """Return the JSON representation required by the result contract."""
        return {
            "path": self.path,
            "name": self.name,
            "mime_type": self.mime_type,
            "size_bytes": self.size_bytes,
            "kind": self.kind,
        }


@dataclass
class ToolOutcome:
    """What a tool handler returns before report totals are measured."""

    outputs: list[OutputFile] = field(default_factory=list)
    details: dict[str, Any] = field(default_factory=dict)
    message_fa: str = "انجام شد ✅"


def _limit_int(raw_limits: dict[str, Any], key: str, default: int) -> int:
    value = raw_limits.get(key, default)
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise WorkerError(
            INVALID_INPUT,
            f"مقدار limit «{key}» باید عدد صحیح مثبت باشد.",
            {"field": f"limits.{key}"},
        )
    return value


def _limit_number(raw_limits: dict[str, Any], key: str, default: float) -> float:
    value = raw_limits.get(key, default)
    if (
        isinstance(value, bool)
        or not isinstance(value, (int, float))
        or not math.isfinite(float(value))
        or float(value) <= 0
    ):
        raise WorkerError(
            INVALID_INPUT,
            f"مقدار limit «{key}» باید عدد مثبت باشد.",
            {"field": f"limits.{key}"},
        )
    return float(value)


def parse_limits(raw: Any) -> LimitValues:
    """Validate the optional ``limits`` object and apply safe defaults."""
    if raw is None:
        raw = {}
    if not isinstance(raw, dict):
        raise WorkerError(INVALID_INPUT, "بخش limits باید یک شیء JSON باشد.", {"field": "limits"})
    return LimitValues(
        max_input_bytes=_limit_int(raw, "max_input_bytes", DEFAULT_MAX_INPUT_BYTES),
        max_pixels=_limit_int(raw, "max_pixels", DEFAULT_MAX_PIXELS),
        max_pdf_pages=_limit_int(raw, "max_pdf_pages", DEFAULT_MAX_PDF_PAGES),
        timeout_seconds=_limit_number(raw, "timeout_seconds", DEFAULT_TIMEOUT_SECONDS),
        max_extracted_bytes=_limit_int(raw, "max_extracted_bytes", DEFAULT_MAX_EXTRACTED_BYTES),
        max_archive_files=_limit_int(raw, "max_archive_files", DEFAULT_MAX_ARCHIVE_FILES),
    )


def parse_job(payload: Any) -> Job:
    """Validate a decoded job JSON object and return a ``Job``."""
    if not isinstance(payload, dict):
        raise WorkerError(INVALID_INPUT, "ساختار job باید یک شیء JSON باشد.", {"field": "job"})

    job_id = payload.get("job_id")
    if isinstance(job_id, bool) or not isinstance(job_id, int) or job_id < 0:
        raise WorkerError(
            INVALID_INPUT,
            "شناسه job باید عدد صحیح نامنفی باشد.",
            {"field": "job_id"},
        )

    tool_id = payload.get("tool_id")
    if not isinstance(tool_id, str) or not tool_id.strip():
        raise WorkerError(INVALID_INPUT, "شناسه ابزار نامعتبر است.", {"field": "tool_id"})
    tool_id = tool_id.strip()

    raw_paths = payload.get("input_paths", [])
    if not isinstance(raw_paths, list):
        raise WorkerError(
            INVALID_INPUT,
            "input_paths باید یک فهرست باشد.",
            {"field": "input_paths"},
        )
    input_paths: list[str] = []
    for index, value in enumerate(raw_paths):
        if not isinstance(value, str) or not value.strip() or "\x00" in value:
            raise WorkerError(
                INVALID_INPUT,
                "یکی از مسیرهای ورودی نامعتبر است.",
                {"field": f"input_paths[{index}]"},
            )
        input_paths.append(value)

    raw_params = payload.get("params", {})
    if raw_params is None:
        raw_params = {}
    if not isinstance(raw_params, dict):
        raise WorkerError(INVALID_INPUT, "بخش params باید یک شیء JSON باشد.", {"field": "params"})

    limits = parse_limits(payload.get("limits", {}))

    return Job(
        job_id=job_id,
        tool_id=tool_id,
        input_paths=tuple(input_paths),
        params=dict(raw_params),
        limits=limits,
    )


def json_safe(value: Any) -> Any:
    """Convert report values to JSON-safe primitives without losing Unicode."""
    if value is None or isinstance(value, (str, bool, int)):
        return value
    if isinstance(value, float):
        return value if math.isfinite(value) else None
    if isinstance(value, Path):
        return value.name
    if isinstance(value, dict):
        return {str(key): json_safe(item) for key, item in value.items()}
    if isinstance(value, (list, tuple, set, frozenset)):
        return [json_safe(item) for item in value]
    return str(value)


class JobContext:
    """Per-job paths, limits, deadline checks, temp files, and atomic outputs."""

    def __init__(self, job: Job, out_dir: Path) -> None:
        self.job_id = job.job_id
        self.tool_id = job.tool_id
        self.limits = job.limits
        self.out_dir = out_dir.expanduser().resolve()
        self.out_dir.mkdir(parents=True, exist_ok=True)
        if not self.out_dir.is_dir():
            raise WorkerError(INVALID_INPUT, "مسیر خروجی یک پوشه نیست.", {"field": "out_dir"})

        self.started_at = time.monotonic()
        self.deadline = self.started_at + self.limits.timeout_seconds
        self._temp_paths: set[Path] = set()
        self._reserved_names: set[str] = set()
        self._reserved_abs: set[Path] = set()
        self._published: list[Path] = []
        self.input_paths: tuple[Path, ...] = tuple(self._validate_input(p) for p in job.input_paths)

    @property
    def input_bytes(self) -> int:
        """Actual total size in bytes of all validated input files."""
        return sum(path.stat().st_size for path in self.input_paths)

    def _validate_input(self, raw_path: str) -> Path:
        path = Path(raw_path).expanduser()
        try:
            path = path.resolve(strict=True)
        except (OSError, RuntimeError) as exc:
            raise WorkerError(
                INVALID_INPUT,
                "فایل ورودی پیدا نشد.",
                {"path": raw_path},
            ) from exc
        if not path.is_file():
            raise WorkerError(
                INVALID_INPUT,
                "مسیر ورودی باید یک فایل معمولی باشد.",
                {"path": raw_path},
            )
        try:
            size = path.stat().st_size
        except OSError as exc:
            raise WorkerError(INVALID_INPUT, "فایل ورودی قابل خواندن نیست.", {"path": raw_path}) from exc
        if size > self.limits.max_input_bytes:
            raise WorkerError(
                LIMIT_EXCEEDED,
                "حجم فایل ورودی از حد مجاز بیشتر است.",
                {
                    "max_input_bytes": self.limits.max_input_bytes,
                    "input_bytes": size,
                },
            )
        self._reserved_abs.add(path)
        return path

    def check_deadline(self) -> None:
        """Raise ``LIMIT_EXCEEDED`` when the job deadline has passed."""
        if time.monotonic() > self.deadline:
            raise WorkerError(
                LIMIT_EXCEEDED,
                "زمان پردازش بیش از حد مجاز طول کشید.",
                {"timeout_seconds": self.limits.timeout_seconds},
            )

    def new_temp(self, suffix: str = ".tmp", *, directory: bool = False) -> Path:
        """Create a hidden, collision-free temporary file or directory in out-dir."""
        self.check_deadline()
        token = uuid.uuid4().hex
        if directory:
            path = self.out_dir / f".anjamino-tmp-{token}"
            path.mkdir(mode=0o700)
            self._temp_paths.add(path)
            return path
        safe_suffix = "".join(ch for ch in suffix if ch.isalnum() or ch == ".")[:24]
        if safe_suffix and not safe_suffix.startswith("."):
            safe_suffix = "." + safe_suffix
        path = self.out_dir / f".anjamino-tmp-{token}{safe_suffix}"
        self._temp_paths.add(path)
        return path

    def discard_temp(self, path: Path) -> None:
        """Remove a tracked temporary file or directory without raising."""
        self._temp_paths.discard(path)
        try:
            if path.is_dir() and not path.is_symlink():
                shutil.rmtree(path, ignore_errors=True)
            else:
                path.unlink(missing_ok=True)
        except OSError:
            pass

    def cleanup(self) -> None:
        """Remove all temporary paths that were not published."""
        for path in list(self._temp_paths):
            self.discard_temp(path)

    def _candidate_is_free(self, destination: Path) -> bool:
        if destination.name in self._reserved_names:
            return False
        if destination.exists():
            return False
        try:
            resolved = destination.resolve()
        except OSError:
            return False
        return resolved not in self._reserved_abs

    def _allocate_name(self, preferred_name: str, fallback: str = "output") -> str:
        base = sanitize_filename(preferred_name, fallback=fallback)
        candidate = base
        stem = Path(base).stem or fallback
        suffix = Path(base).suffix
        counter = 1
        while not self._candidate_is_free(self.out_dir / candidate):
            candidate = f"{stem}-{counter}{suffix}"
            counter += 1
        self._reserved_names.add(candidate)
        return candidate

    def publish(
        self,
        tmp_path: Path,
        preferred_name: str,
        mime_type: str,
        kind: str,
    ) -> OutputFile:
        """Atomically move a temp file to a collision-free final name in out-dir."""
        tmp_path = Path(tmp_path)
        if tmp_path.parent.resolve() != self.out_dir:
            raise WorkerError(INVALID_INPUT, "فایل موقت خارج از پوشه خروجی است.")
        if not tmp_path.is_file():
            raise WorkerError(INVALID_INPUT, "فایل موقت خروجی پیدا نشد.")
        name = self._allocate_name(preferred_name)
        destination = self.out_dir / name
        os.replace(tmp_path, destination)
        self._temp_paths.discard(tmp_path)
        self._published.append(destination)
        return OutputFile(
            path=name,
            name=name,
            mime_type=mime_type,
            size_bytes=destination.stat().st_size,
            kind=kind,
        )

    def write_bytes(
        self,
        preferred_name: str,
        data: bytes,
        mime_type: str,
        kind: str,
    ) -> OutputFile:
        """Write bytes atomically to a new output file."""
        suffix = Path(sanitize_filename(preferred_name)).suffix or ".bin"
        tmp_path = self.new_temp(suffix)
        try:
            with open(tmp_path, "wb") as handle:
                handle.write(data)
                handle.flush()
                os.fsync(handle.fileno())
            return self.publish(tmp_path, preferred_name, mime_type, kind)
        except Exception:
            self.discard_temp(tmp_path)
            raise

    def write_text(
        self,
        preferred_name: str,
        text: str,
        mime_type: str = "text/plain",
        kind: str = "text",
    ) -> OutputFile:
        """Write UTF-8 text atomically to a new output file."""
        return self.write_bytes(preferred_name, text.encode("utf-8"), mime_type, kind)

    def write_json(
        self,
        preferred_name: str,
        payload: dict[str, Any],
        mime_type: str = "application/json",
        kind: str = "json",
    ) -> OutputFile:
        """Write a pretty-printed UTF-8 JSON report file."""
        text = json.dumps(json_safe(payload), ensure_ascii=False, indent=2) + "\n"
        return self.write_text(preferred_name, text, mime_type, kind)

    def copy_input_to_preferred(
        self,
        source: Path,
        preferred_name: str,
        mime_type: str,
        kind: str,
    ) -> OutputFile:
        """Copy an input to an output atomically, never overwriting the source."""
        from .safety import copy_file_streaming

        tmp_path = self.new_temp(Path(preferred_name).suffix or ".bin")
        try:
            copy_file_streaming(source, tmp_path, ctx=self)
            return self.publish(tmp_path, preferred_name, mime_type, kind)
        except Exception:
            self.discard_temp(tmp_path)
            raise

    def publish_directory(self, tmp_dir: Path, preferred_name: str) -> str:
        """Atomically rename a staged temp directory to a collision-free name."""
        tmp_dir = Path(tmp_dir)
        if tmp_dir.parent.resolve() != self.out_dir or not tmp_dir.is_dir():
            raise WorkerError(INVALID_INPUT, "پوشه موقت خروجی پیدا نشد.")
        name = self._allocate_name(preferred_name, fallback="extracted")
        destination = self.out_dir / name
        os.replace(tmp_dir, destination)
        self._temp_paths.discard(tmp_dir)
        self._published.append(destination)
        return name

    def register_existing(self, relative_path: Path, mime_type: str, kind: str) -> OutputFile:
        """Register a file already created inside out-dir as an output."""
        relative = Path(relative_path)
        if relative.is_absolute():
            raise WorkerError(INVALID_INPUT, "مسیر خروجی باید نسبی باشد.")
        absolute = (self.out_dir / relative).resolve()
        try:
            absolute.relative_to(self.out_dir)
        except ValueError as exc:
            raise WorkerError(INVALID_INPUT, "مسیر خروجی خارج از پوشه مجاز است.") from exc
        if not absolute.is_file():
            raise WorkerError(INVALID_INPUT, "فایل خروجی پیدا نشد.")
        posix_path = relative.as_posix()
        return OutputFile(
            path=posix_path,
            name=absolute.name,
            mime_type=mime_type,
            size_bytes=absolute.stat().st_size,
            kind=kind,
        )

    def rollback_outputs(self) -> None:
        """Remove every file or directory published by this job after a failure.

        Published names are collision-free, so nothing pre-existing in out-dir
        is removed. Inputs are reserved and can never be published names.
        """
        for path in reversed(self._published):
            try:
                if path.is_dir() and not path.is_symlink():
                    shutil.rmtree(path, ignore_errors=True)
                else:
                    path.unlink(missing_ok=True)
            except OSError:
                pass
        self._published.clear()


def build_success_result(
    job_id: int,
    tool_id: str,
    outcome: ToolOutcome,
    input_bytes: int,
) -> dict[str, Any]:
    """Build a success result using measured input and output sizes."""
    output_bytes = sum(output.size_bytes for output in outcome.outputs)
    if input_bytes > 0:
        saved_percent = round((input_bytes - output_bytes) / input_bytes * 100.0, 2)
    else:
        saved_percent = 0.0
    return {
        "ok": True,
        "job_id": job_id,
        "tool_id": tool_id,
        "outputs": [output.to_dict() for output in outcome.outputs],
        "report": {
            "input_bytes": input_bytes,
            "output_bytes": output_bytes,
            "saved_percent": saved_percent,
            "details": json_safe(outcome.details),
        },
        "message_fa": outcome.message_fa,
    }


def build_error_result(
    job_id: int | None,
    tool_id: str,
    error: WorkerError,
) -> dict[str, Any]:
    """Build the stable error result. No traceback is ever included."""
    return {
        "ok": False,
        "job_id": job_id,
        "tool_id": tool_id,
        "error_code": error.code,
        "message_fa": error.message_fa,
        "details": json_safe(error.details),
    }


def iter_file_chunks(path: Path, chunk_size: int = 1024 * 1024) -> Iterator[bytes]:
    """Yield file contents in bounded chunks."""
    with open(path, "rb") as handle:
        while True:
            chunk = handle.read(chunk_size)
            if not chunk:
                break
            yield chunk
