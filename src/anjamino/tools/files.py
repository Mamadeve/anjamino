from __future__ import annotations

import hashlib
import io
import zipfile
from pathlib import PurePosixPath

from ..models import Artifact, InputKind
from ..router import detect_bytes


def _bytes(artifact: Artifact) -> bytes:
    if isinstance(artifact.data, bytes):
        return artifact.data
    return str(artifact.data).encode()


def inspect_file(artifact: Artifact, params: dict) -> Artifact:
    data = _bytes(artifact)
    kind = detect_bytes(data, artifact.filename)
    summary = (
        f"filename: {artifact.filename or '-'}\n"
        f"detected_kind: {kind.value}\n"
        f"size_bytes: {len(data)}\n"
        f"sha256: {hashlib.sha256(data).hexdigest()}"
    )
    return Artifact(kind=InputKind.TEXT, data=summary,
                    metadata={"size_bytes": len(data), "detected_kind": kind.value})


def hash_file(artifact: Artifact, params: dict) -> Artifact:
    algorithm = str(params.get("algorithm", "sha256")).lower()
    if algorithm not in {"sha1", "sha256", "sha384", "sha512", "md5"}:
        raise ValueError(f"unsupported hash algorithm: {algorithm}")
    return Artifact(kind=InputKind.TEXT,
                    data=hashlib.new(algorithm, _bytes(artifact)).hexdigest())


def zip_create(artifact: Artifact, params: dict) -> Artifact:
    name = params.get("name") or artifact.filename or "file.bin"
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr(str(name), _bytes(artifact))
    return Artifact(kind=InputKind.ARCHIVE, data=buffer.getvalue(),
                    filename=params.get("archive_name", "archive.zip"))


def _safe_members(archive: zipfile.ZipFile) -> list[zipfile.ZipInfo]:
    members = []
    for info in archive.infolist():
        path = PurePosixPath(info.filename)
        if path.is_absolute() or ".." in path.parts:
            raise ValueError(f"unsafe path in archive: {info.filename}")
        members.append(info)
    return members


def zip_list(artifact: Artifact, params: dict) -> Artifact:
    with zipfile.ZipFile(io.BytesIO(_bytes(artifact))) as archive:
        members = _safe_members(archive)
        lines = [f"{m.filename}\t{m.file_size}" for m in members if not m.is_dir()]
    return Artifact(kind=InputKind.TEXT, data="\n".join(lines),
                    metadata={"members": len(lines)})


def zip_extract(artifact: Artifact, params: dict) -> Artifact:
    member = params.get("member")
    if not member:
        raise ValueError("zip_extract needs params.member")
    with zipfile.ZipFile(io.BytesIO(_bytes(artifact))) as archive:
        _safe_members(archive)
        data = archive.read(str(member))
    return Artifact(kind=detect_bytes(data, str(member)), data=data,
                    filename=PurePosixPath(str(member)).name)


def rename_file(artifact: Artifact, params: dict) -> Artifact:
    name = params.get("name")
    if not name:
        raise ValueError("rename_file needs params.name")
    return Artifact(kind=artifact.kind, data=artifact.data, filename=str(name),
                    metadata=dict(artifact.metadata))
