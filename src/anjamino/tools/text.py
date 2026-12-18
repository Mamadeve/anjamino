from __future__ import annotations

import re
import unicodedata

from ..models import Artifact, InputKind

EXTRACTORS = {
    "urls": r"https?://[^\s<>()\[\]{}]+",
    "emails": r"[\w.+-]+@[\w-]+\.[\w.-]+",
    "hashtags": r"#\w+",
    "mentions": r"@\w+",
    "numbers": r"-?\d+(?:[.,]\d+)?",
}


def _out(text: str, source: Artifact) -> Artifact:
    return Artifact(kind=InputKind.TEXT, data=text, filename=source.filename)


def clean(artifact: Artifact, params: dict) -> Artifact:
    text = str(artifact.data).replace("\r\n", "\n").replace("\r", "\n")
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
    if params.get("remove_empty", True):
        lines = [line for line in lines if line]
    return _out("\n".join(lines), artifact)


def dedupe_lines(artifact: Artifact, params: dict) -> Artifact:
    seen: set[str] = set()
    kept = []
    for line in str(artifact.data).splitlines():
        key = line.strip().lower() if params.get("ignore_case") else line.strip()
        if key not in seen:
            seen.add(key)
            kept.append(line)
    return _out("\n".join(kept), artifact)


def sort_lines(artifact: Artifact, params: dict) -> Artifact:
    lines = str(artifact.data).splitlines()
    lines.sort(key=lambda s: s.lower(), reverse=bool(params.get("reverse")))
    return _out("\n".join(lines), artifact)


def extract(artifact: Artifact, params: dict) -> Artifact:
    kind = params.get("kind", "urls")
    if kind not in EXTRACTORS:
        raise ValueError(f"extract kind must be one of {sorted(EXTRACTORS)}")
    found = re.findall(EXTRACTORS[kind], str(artifact.data), flags=re.UNICODE)
    if params.get("unique", True):
        found = list(dict.fromkeys(found))
    return _out("\n".join(found), artifact)


def _words(text: str) -> list[str]:
    return re.findall(r"[A-Za-z0-9]+", text)


def convert_case(artifact: Artifact, params: dict) -> Artifact:
    text = str(artifact.data)
    mode = params.get("mode", "lower")
    words = _words(text)
    if mode == "upper":
        result = text.upper()
    elif mode == "lower":
        result = text.lower()
    elif mode == "title":
        result = text.title()
    elif mode == "sentence":
        result = text[:1].upper() + text[1:].lower() if text else text
    elif mode == "camel":
        result = (words[0].lower() + "".join(w.title() for w in words[1:])) if words else ""
    elif mode == "pascal":
        result = "".join(w.title() for w in words)
    elif mode == "snake":
        result = "_".join(w.lower() for w in words)
    elif mode == "kebab":
        result = "-".join(w.lower() for w in words)
    elif mode == "constant":
        result = "_".join(w.upper() for w in words)
    else:
        raise ValueError(f"unknown case mode: {mode}")
    return _out(result, artifact)


def slug(artifact: Artifact, params: dict) -> Artifact:
    text = unicodedata.normalize("NFKD", str(artifact.data))
    text = text.encode("ascii", "ignore").decode("ascii").lower()
    return _out(re.sub(r"[^a-z0-9]+", "-", text).strip("-"), artifact)


def word_count(artifact: Artifact, params: dict) -> Artifact:
    text = str(artifact.data)
    words = len(re.findall(r"\S+", text))
    lines = len(text.splitlines()) if text else 0
    summary = (
        f"words: {words}\ncharacters: {len(text)}\n"
        f"characters_no_spaces: {len(re.sub(r'\\s', '', text))}\nlines: {lines}"
    )
    return Artifact(
        kind=InputKind.TEXT,
        data=summary,
        metadata={"words": words, "characters": len(text), "lines": lines},
    )


def find_replace(artifact: Artifact, params: dict) -> Artifact:
    find = params.get("find")
    if not find:
        raise ValueError("find_replace needs params.find")
    replace = str(params.get("replace", ""))
    text = str(artifact.data)
    if params.get("regex"):
        result = re.sub(str(find), replace, text)
    else:
        result = text.replace(str(find), replace)
    return _out(result, artifact)
