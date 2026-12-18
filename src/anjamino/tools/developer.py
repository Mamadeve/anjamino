from __future__ import annotations

import base64
import hashlib
import json
import uuid
from datetime import datetime, timezone
from urllib.parse import parse_qsl, quote, unquote, urlencode, urlparse, urlunparse

from ..models import Artifact, InputKind

TRACKING_PARAMS = {"fbclid", "gclid", "dclid", "msclkid", "igshid", "mc_cid", "mc_eid"}


def _text_out(text: str) -> Artifact:
    return Artifact(kind=InputKind.TEXT, data=text)


def json_format(artifact: Artifact, params: dict) -> Artifact:
    value = json.loads(str(artifact.data))
    if params.get("minify"):
        result = json.dumps(value, ensure_ascii=False, separators=(",", ":"),
                            sort_keys=bool(params.get("sort_keys")))
    else:
        result = json.dumps(value, ensure_ascii=False,
                            indent=int(params.get("indent", 2)),
                            sort_keys=bool(params.get("sort_keys")))
    return Artifact(kind=InputKind.JSON, data=result)


def json_validate(artifact: Artifact, params: dict) -> Artifact:
    try:
        value = json.loads(str(artifact.data))
    except json.JSONDecodeError as exc:
        return _text_out(f"invalid JSON: line {exc.lineno}, column {exc.colno}: {exc.msg}")
    return _text_out(f"valid JSON ({type(value).__name__})")


def base64_encode(artifact: Artifact, params: dict) -> Artifact:
    raw = artifact.data if isinstance(artifact.data, bytes) else str(artifact.data).encode()
    return _text_out(base64.b64encode(raw).decode())


def base64_decode(artifact: Artifact, params: dict) -> Artifact:
    raw = base64.b64decode(str(artifact.data).strip(), validate=True)
    try:
        return _text_out(raw.decode())
    except UnicodeDecodeError:
        return Artifact(kind=InputKind.FILE, data=raw, filename="decoded.bin")


def url_encode(artifact: Artifact, params: dict) -> Artifact:
    return _text_out(quote(str(artifact.data), safe=""))


def url_decode(artifact: Artifact, params: dict) -> Artifact:
    return _text_out(unquote(str(artifact.data)))


def url_clean(artifact: Artifact, params: dict) -> Artifact:
    parsed = urlparse(str(artifact.data).strip())
    kept = [
        (k, v) for k, v in parse_qsl(parsed.query, keep_blank_values=True)
        if not k.lower().startswith("utm_") and k.lower() not in TRACKING_PARAMS
    ]
    return Artifact(
        kind=InputKind.URL,
        data=urlunparse(parsed._replace(query=urlencode(kept))),
    )


def hash_text(artifact: Artifact, params: dict) -> Artifact:
    algorithm = str(params.get("algorithm", "sha256")).lower()
    if algorithm not in {"sha1", "sha256", "sha384", "sha512", "md5"}:
        raise ValueError(f"unsupported hash algorithm: {algorithm}")
    raw = artifact.data if isinstance(artifact.data, bytes) else str(artifact.data).encode()
    return _text_out(hashlib.new(algorithm, raw).hexdigest())


def uuid_generate(artifact: Artifact, params: dict) -> Artifact:
    count = max(1, min(int(params.get("count", 1)), 100))
    return _text_out("\n".join(str(uuid.uuid4()) for _ in range(count)))


def jwt_decode(artifact: Artifact, params: dict) -> Artifact:
    parts = str(artifact.data).strip().split(".")
    if len(parts) != 3:
        raise ValueError("JWT must have three dot-separated parts")

    def decode(part: str):
        padded = part + "=" * (-len(part) % 4)
        return json.loads(base64.urlsafe_b64decode(padded))

    result = {"header": decode(parts[0]), "payload": decode(parts[1]),
              "signature_verified": False}
    return Artifact(kind=InputKind.JSON,
                    data=json.dumps(result, ensure_ascii=False, indent=2))


def timestamp_convert(artifact: Artifact, params: dict) -> Artifact:
    raw = str(artifact.data).strip()
    try:
        value = float(raw)
    except ValueError:
        moment = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if moment.tzinfo is None:
            moment = moment.replace(tzinfo=timezone.utc)
        return _text_out(str(int(moment.timestamp())))
    if abs(value) > 10_000_000_000:  # milliseconds
        value /= 1000
    moment = datetime.fromtimestamp(value, tz=timezone.utc)
    return _text_out(moment.isoformat().replace("+00:00", "Z"))
