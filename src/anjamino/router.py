from __future__ import annotations

import json
import mimetypes
import re
from pathlib import Path

from .models import Artifact, InputKind

MAGIC: tuple[tuple[bytes, InputKind], ...] = (
    (b"%PDF-", InputKind.PDF),
    (b"\xff\xd8\xff", InputKind.IMAGE),
    (b"\x89PNG\r\n\x1a\n", InputKind.IMAGE),
    (b"GIF87a", InputKind.IMAGE),
    (b"GIF89a", InputKind.IMAGE),
    (b"PK\x03\x04", InputKind.ARCHIVE),
    (b"ID3", InputKind.AUDIO),
    (b"\xff\xfb", InputKind.AUDIO),
    (b"OggS", InputKind.AUDIO),
    (b"fLaC", InputKind.AUDIO),
)

EXT_KIND = {
    ".jpg": InputKind.IMAGE, ".jpeg": InputKind.IMAGE, ".png": InputKind.IMAGE,
    ".webp": InputKind.IMAGE, ".avif": InputKind.IMAGE, ".gif": InputKind.IMAGE,
    ".bmp": InputKind.IMAGE, ".heic": InputKind.IMAGE, ".svg": InputKind.IMAGE,
    ".pdf": InputKind.PDF,
    ".mp3": InputKind.AUDIO, ".wav": InputKind.AUDIO, ".ogg": InputKind.AUDIO,
    ".m4a": InputKind.AUDIO, ".flac": InputKind.AUDIO,
    ".mp4": InputKind.VIDEO, ".mkv": InputKind.VIDEO, ".mov": InputKind.VIDEO,
    ".webm": InputKind.VIDEO, ".avi": InputKind.VIDEO,
    ".zip": InputKind.ARCHIVE, ".rar": InputKind.ARCHIVE, ".7z": InputKind.ARCHIVE,
    ".tar": InputKind.ARCHIVE, ".gz": InputKind.ARCHIVE,
    ".csv": InputKind.DATA, ".tsv": InputKind.DATA, ".xlsx": InputKind.DATA,
    ".json": InputKind.JSON, ".yaml": InputKind.DATA, ".yml": InputKind.DATA,
    ".xml": InputKind.DATA,
}

URL_RE = re.compile(r"^https?://\S+$", re.IGNORECASE)


def detect_bytes(data: bytes, filename: str | None = None) -> InputKind:
    for magic, kind in MAGIC:
        if data.startswith(magic):
            return kind
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] in (b"WEBP", b"WAVE"):
        return InputKind.IMAGE if data[8:12] == b"WEBP" else InputKind.AUDIO
    if len(data) >= 12 and data[4:8] == b"ftyp":
        return InputKind.VIDEO
    if filename:
        kind = EXT_KIND.get(Path(filename).suffix.lower())
        if kind:
            return kind
        mime, _ = mimetypes.guess_type(filename)
        if mime:
            top = mime.split("/", 1)[0]
            if top in {"image", "audio", "video"}:
                return InputKind(top)
    return InputKind.FILE


def detect_text(text: str) -> InputKind:
    stripped = text.strip()
    if URL_RE.match(stripped):
        return InputKind.URL
    if stripped[:1] in "{[":
        try:
            json.loads(stripped)
            return InputKind.JSON
        except (ValueError, TypeError):
            pass
    return InputKind.TEXT


def artifact_from_text(text: str) -> Artifact:
    return Artifact(kind=detect_text(text), data=text)


def artifact_from_bytes(data: bytes, filename: str | None = None) -> Artifact:
    return Artifact(kind=detect_bytes(data, filename), data=data, filename=filename)
