"""Command-line entry point for the Anjamino worker contract."""

from __future__ import annotations

import argparse
import json
import os
import sys
import uuid
from pathlib import Path
from typing import Any, Sequence

from .contracts import build_error_result
from .errors import INVALID_INPUT, LIMIT_EXCEEDED, PROCESSING_FAILED, WorkerError
from .registry import execute_job_payload

_MAX_JOB_FILE_BYTES = 16 * 1024 * 1024


def build_parser() -> argparse.ArgumentParser:
    """Build the ``run`` command parser."""
    parser = argparse.ArgumentParser(prog="anjamino-worker", description="Anjamino local file-processing worker")
    subparsers = parser.add_subparsers(dest="command", required=True)
    run_parser = subparsers.add_parser("run", help="Run one job JSON file")
    run_parser.add_argument("--job", required=True, help="Path to job JSON")
    run_parser.add_argument("--out-dir", required=True, help="Directory for outputs and result.json")
    return parser


def _safe_ids(payload: Any) -> tuple[int | None, str]:
    if not isinstance(payload, dict):
        return None, ""
    raw_job_id = payload.get("job_id")
    job_id = (
        raw_job_id if isinstance(raw_job_id, int) and not isinstance(raw_job_id, bool) and raw_job_id >= 0 else None
    )
    raw_tool_id = payload.get("tool_id")
    return job_id, raw_tool_id if isinstance(raw_tool_id, str) else ""


def _read_job_file(job_path: Path) -> tuple[Any | None, WorkerError | None]:
    path = job_path.expanduser()
    try:
        resolved = path.resolve(strict=True)
        if not resolved.is_file():
            return None, WorkerError(INVALID_INPUT, "فایل job باید یک فایل معمولی باشد.", {"reason": "not_a_file"})
        size = resolved.stat().st_size
        if size > _MAX_JOB_FILE_BYTES:
            return None, WorkerError(
                LIMIT_EXCEEDED,
                "حجم فایل job بیش از حد مجاز است.",
                {"max_job_file_bytes": _MAX_JOB_FILE_BYTES, "size_bytes": size},
            )
        raw_text = resolved.read_text(encoding="utf-8-sig")
    except FileNotFoundError:
        return None, WorkerError(INVALID_INPUT, "فایل job پیدا نشد.", {"reason": "job_file_not_found"})
    except (OSError, UnicodeDecodeError):
        return None, WorkerError(INVALID_INPUT, "فایل job قابل خواندن نیست.", {"reason": "job_file_unreadable"})
    try:
        return json.loads(raw_text), None
    except json.JSONDecodeError:
        return None, WorkerError(INVALID_INPUT, "فایل job باید JSON معتبر باشد.", {"reason": "invalid_json"})


def run_job_file(job_path: str | Path, out_dir: str | Path) -> dict[str, Any]:
    """Read a job file, execute it, and return the result dictionary."""
    out_path = Path(out_dir).expanduser()
    try:
        out_path.mkdir(parents=True, exist_ok=True)
        out_path = out_path.resolve()
    except OSError as exc:
        return build_error_result(
            None,
            "",
            WorkerError(
                PROCESSING_FAILED,
                "ساخت پوشه خروجی ممکن نشد.",
                {"error_type": type(exc).__name__},
            ),
        )

    payload, read_error = _read_job_file(Path(job_path))
    if read_error is not None:
        job_id, tool_id = _safe_ids(payload)
        return build_error_result(job_id, tool_id, read_error)
    job_id, tool_id = _safe_ids(payload)
    try:
        return execute_job_payload(payload, out_path)
    except Exception as exc:  # Final safety net: never print a traceback to stdout/result.json.
        return build_error_result(
            job_id,
            tool_id,
            WorkerError(
                PROCESSING_FAILED,
                "پردازش job با خطای پیش‌بینی‌نشده روبه‌رو شد.",
                {"error_type": type(exc).__name__},
            ),
        )


def serialize_result(result: dict[str, Any]) -> str:
    """Serialize a result exactly once so stdout and result.json match."""
    return json.dumps(result, ensure_ascii=False, indent=2) + "\n"


def _atomic_write_result(out_dir: Path, payload: str) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    tmp_path = out_dir / f".anjamino-result-{uuid.uuid4().hex}.tmp"
    try:
        data = payload.encode("utf-8")
        with open(tmp_path, "wb") as handle:
            handle.write(data)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_path, out_dir / "result.json")
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise


def _emit_stdout(payload: str) -> None:
    data = payload.encode("utf-8")
    buffer = getattr(sys.stdout, "buffer", None)
    if buffer is not None:
        buffer.write(data)
        buffer.flush()
    else:
        sys.stdout.write(payload)
        sys.stdout.flush()


def main(argv: Sequence[str] | None = None) -> int:
    """CLI entry point: write result.json, print the same JSON, and set exit status."""
    parser = build_parser()
    args = parser.parse_args(argv)
    out_dir = Path(args.out_dir).expanduser()
    result = run_job_file(Path(args.job), out_dir)
    payload = serialize_result(result)
    try:
        _atomic_write_result(out_dir.expanduser().resolve(), payload)
    except OSError as exc:
        fallback = build_error_result(
            result.get("job_id") if isinstance(result.get("job_id"), int) else None,
            result.get("tool_id") if isinstance(result.get("tool_id"), str) else "",
            WorkerError(
                PROCESSING_FAILED,
                "نوشتن فایل result.json ممکن نشد.",
                {"error_type": type(exc).__name__},
            ),
        )
        _emit_stdout(serialize_result(fallback))
        return 1
    _emit_stdout(payload)
    return 0 if result.get("ok") is True else 1


if __name__ == "__main__":
    raise SystemExit(main())
