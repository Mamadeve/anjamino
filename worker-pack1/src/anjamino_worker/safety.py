"""Shared safety helpers: parameters, filenames, hashing, archive paths, deadlines."""

from __future__ import annotations

import contextlib
import hashlib
import math
import os
import re
import signal
import threading
import unicodedata
from pathlib import Path
from typing import Any, Iterator, Sequence

from .errors import INVALID_INPUT, LIMIT_EXCEEDED, WorkerError

_MISSING = object()
_WINDOWS_RESERVED = {
    "con",
    "prn",
    "aux",
    "nul",
    *(f"com{i}" for i in range(1, 10)),
    *(f"lpt{i}" for i in range(1, 10)),
}
# Remove bidi override/isolate controls that can spoof file extensions.
_BIDI_CONTROLS = {0x202A, 0x202B, 0x202C, 0x202D, 0x202E, 0x2066, 0x2067, 0x2068, 0x2069, 0x200E, 0x200F, 0x061C}
_UNSAFE_FILENAME_CHARS = re.compile(r'[<>:"/\\|?*\x00-\x1f\x7f]')
_DRIVE_PREFIX = re.compile(r"^[A-Za-z]:")


def _param_error(key: str, message: str, **extra: Any) -> WorkerError:
    details = {"param": key}
    details.update(extra)
    return WorkerError(INVALID_INPUT, message, details)


def int_param(
    params: dict[str, Any],
    key: str,
    default: int | None = None,
    *,
    minimum: int | None = None,
    maximum: int | None = None,
    required: bool = False,
) -> int | None:
    """Read a strict integer parameter (booleans are rejected)."""
    if key not in params or params[key] is None:
        if required:
            raise _param_error(key, f"پارامتر «{key}» الزامی است.")
        return default
    value = params[key]
    if isinstance(value, bool) or not isinstance(value, int):
        raise _param_error(key, f"پارامتر «{key}» باید عدد صحیح باشد.")
    if minimum is not None and value < minimum:
        raise _param_error(key, f"پارامتر «{key}» باید دست‌کم {minimum} باشد.", minimum=minimum)
    if maximum is not None and value > maximum:
        raise _param_error(key, f"پارامتر «{key}» باید حداکثر {maximum} باشد.", maximum=maximum)
    return value


def number_param(
    params: dict[str, Any],
    key: str,
    default: float | None = None,
    *,
    minimum: float | None = None,
    maximum: float | None = None,
    required: bool = False,
) -> float | None:
    """Read a finite numeric parameter (booleans are rejected)."""
    if key not in params or params[key] is None:
        if required:
            raise _param_error(key, f"پارامتر «{key}» الزامی است.")
        return default
    value = params[key]
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(float(value)):
        raise _param_error(key, f"پارامتر «{key}» باید عدد باشد.")
    number = float(value)
    if minimum is not None and number < minimum:
        raise _param_error(key, f"پارامتر «{key}» باید دست‌کم {minimum} باشد.", minimum=minimum)
    if maximum is not None and number > maximum:
        raise _param_error(key, f"پارامتر «{key}» باید حداکثر {maximum} باشد.", maximum=maximum)
    return number


def bool_param(params: dict[str, Any], key: str, default: bool = False) -> bool:
    """Read a strict JSON boolean parameter."""
    if key not in params or params[key] is None:
        return default
    value = params[key]
    if not isinstance(value, bool):
        raise _param_error(key, f"پارامتر «{key}» باید true یا false باشد.")
    return value


def str_param(
    params: dict[str, Any],
    key: str,
    default: str | None = None,
    *,
    required: bool = False,
    allow_empty: bool = False,
    max_length: int | None = None,
) -> str | None:
    """Read a string parameter with optional length and emptiness checks."""
    if key not in params or params[key] is None:
        if required:
            raise _param_error(key, f"پارامتر «{key}» الزامی است.")
        return default
    value = params[key]
    if not isinstance(value, str):
        raise _param_error(key, f"پارامتر «{key}» باید رشته متنی باشد.")
    if not allow_empty and not value.strip():
        raise _param_error(key, f"پارامتر «{key}» نباید خالی باشد.")
    if max_length is not None and len(value) > max_length:
        raise _param_error(
            key,
            f"طول پارامتر «{key}» نباید بیشتر از {max_length} نویسه باشد.",
            max_length=max_length,
        )
    return value


def enum_param(
    params: dict[str, Any],
    key: str,
    choices: Sequence[str],
    default: str | None = None,
    *,
    required: bool = False,
) -> str | None:
    """Read a string parameter from a fixed set (case-insensitive)."""
    value = str_param(params, key, default, required=required)
    if value is None:
        return None
    lowered = value.strip().lower()
    allowed = tuple(choice.lower() for choice in choices)
    if lowered not in allowed:
        raise _param_error(
            key,
            f"مقدار پارامتر «{key}» باید یکی از این موارد باشد: {', '.join(choices)}.",
            allowed=list(choices),
        )
    return lowered


def _truncate_utf8(text: str, max_bytes: int) -> str:
    encoded = text.encode("utf-8")
    if len(encoded) <= max_bytes:
        return text
    result: list[str] = []
    used = 0
    for char in text:
        size = len(char.encode("utf-8"))
        if used + size > max_bytes:
            break
        result.append(char)
        used += size
    return "".join(result)


def sanitize_filename(name: str, fallback: str = "output") -> str:
    """Make a single safe filename while preserving Persian and Unicode letters."""
    if not isinstance(name, str):
        name = str(name)
    name = unicodedata.normalize("NFC", name)
    name = name.replace("\\", "/").split("/")[-1]
    name = "".join(ch for ch in name if ord(ch) not in _BIDI_CONTROLS and ord(ch) >= 32 and ord(ch) != 127)
    name = _UNSAFE_FILENAME_CHARS.sub("_", name)
    name = name.strip().strip(".").strip()

    if not name:
        name = fallback
    if name.split(".")[0].lower() in _WINDOWS_RESERVED:
        name = "_" + name
    if not name:
        name = "output"

    # Keep the suffix, and keep the whole name below common filesystem limits.
    suffix = "".join(Path(name).suffixes[-2:]) if len(Path(name).suffix) <= 20 else Path(name).suffix
    max_bytes = 200
    if len(name.encode("utf-8")) > max_bytes:
        safe_suffix = _truncate_utf8(suffix, 32)
        stem = name[: len(name) - len(suffix)] if suffix and name.endswith(suffix) else name
        stem_budget = max(1, max_bytes - len(safe_suffix.encode("utf-8")))
        name = _truncate_utf8(stem, stem_budget).rstrip(" .") + safe_suffix
    if not name.strip(" ."):
        name = "output"
    return name


def copy_file_streaming(source: Path, destination: Path, ctx: Any | None = None) -> None:
    """Copy a file in bounded chunks, optionally checking the job deadline."""
    with open(source, "rb") as src, open(destination, "wb") as dst:
        while True:
            if ctx is not None:
                ctx.check_deadline()
            chunk = src.read(1024 * 1024)
            if not chunk:
                break
            dst.write(chunk)
        dst.flush()
        os.fsync(dst.fileno())


def hash_file_streaming(
    source: Path,
    algorithms: Sequence[str],
    ctx: Any | None = None,
) -> dict[str, str]:
    """Hash a file in one streaming pass with the requested algorithms."""
    hashers: dict[str, Any] = {}
    for algorithm in algorithms:
        try:
            hashers[algorithm] = hashlib.new(algorithm)
        except ValueError as exc:
            raise WorkerError(
                INVALID_INPUT,
                "الگوریتم هش درخواستی پشتیبانی نمی‌شود.",
                {"algorithm": algorithm},
            ) from exc
    with open(source, "rb") as handle:
        while True:
            if ctx is not None:
                ctx.check_deadline()
            chunk = handle.read(1024 * 1024)
            if not chunk:
                break
            for hasher in hashers.values():
                hasher.update(chunk)
    return {name: hasher.hexdigest() for name, hasher in hashers.items()}


def sha256_file(source: Path, ctx: Any | None = None) -> str:
    """Return the SHA-256 hex digest of a file."""
    return hash_file_streaming(source, ("sha256",), ctx=ctx)["sha256"]


def safe_archive_parts(name: str, *, is_dir: bool = False) -> tuple[str, ...]:
    """Validate a ZIP entry name and return safe relative path parts.

    Rejects absolute paths, drive letters, ``..`` traversal, empty components,
    NUL bytes, alternate-data-stream colons, and backslash traversal.
    """
    entry_for_error = name[:200] if isinstance(name, str) else repr(name)[:200]
    if not isinstance(name, str) or not name or "\x00" in name:
        raise WorkerError(INVALID_INPUT, "نام یکی از اعضای ZIP نامعتبر است.", {"entry": entry_for_error})

    normalized = name.replace("\\", "/")
    if normalized.startswith("/") or _DRIVE_PREFIX.match(normalized):
        raise WorkerError(INVALID_INPUT, "مسیر مطلق در ZIP مجاز نیست.", {"entry": entry_for_error})

    treated_as_dir = is_dir or normalized.endswith("/")
    body = normalized.rstrip("/") if treated_as_dir else normalized
    if not body:
        raise WorkerError(INVALID_INPUT, "نام یکی از اعضای ZIP نامعتبر است.", {"entry": entry_for_error})
    parts = body.split("/")
    for part in parts:
        if part in ("", ".", ".."):
            raise WorkerError(
                INVALID_INPUT,
                "مسیر خروج از پوشه (path traversal) در ZIP مجاز نیست.",
                {"entry": entry_for_error},
            )
        if ":" in part:
            raise WorkerError(
                INVALID_INPUT,
                "نام یکی از اعضای ZIP نامعتبر است.",
                {"entry": entry_for_error},
            )
    return tuple(parts)


@contextlib.contextmanager
def time_limit_guard(seconds: float) -> Iterator[None]:
    """Enforce a wall-clock limit with SIGALRM on Unix main threads.

    Tools also call ``ctx.check_deadline()`` cooperatively, which covers
    Windows and non-main threads.
    """
    if not hasattr(signal, "SIGALRM") or threading.current_thread() is not threading.main_thread():
        yield
        return

    def _handler(signum: int, frame: Any) -> None:
        raise WorkerError(
            LIMIT_EXCEEDED,
            "زمان پردازش بیش از حد مجاز طول کشید.",
            {"timeout_seconds": seconds},
        )

    old_handler: Any = signal.getsignal(signal.SIGALRM)
    old_timer = signal.setitimer(signal.ITIMER_REAL, 0)
    signal.signal(signal.SIGALRM, _handler)
    signal.setitimer(signal.ITIMER_REAL, max(0.001, float(seconds)))
    try:
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, old_handler)
        if old_timer[0] > 0:
            signal.setitimer(signal.ITIMER_REAL, old_timer[0], old_timer[1])

