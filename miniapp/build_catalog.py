#!/usr/bin/env python3
"""Generate miniapp/catalog.json from docs/COVERAGE.md (single source of truth).

Compact JSON with only the fields app.js / *-studio.js actually read
(verified by grep): id, title, category, categoryFa, desc, plus surface
and client when they carry information. Defaults are omitted: no
"surface" means "worker" (app.js only tests excluded/secure-local/
miniapp, everything else falls through to the worker badge), and no
"client" means no on-device engine. family, status, botAction and
route are not emitted: nothing reads them (botAction/route are
derivable from id; status is folded into surface, with totals kept in
the top-level "counts").

"desc" is not in COVERAGE.md; it is carried over by id from the
existing catalog.json so regeneration never loses it. A tool with no
previous desc simply gets none (app.js treats desc as optional).

Regenerate after any COVERAGE.md change:  python3 miniapp/build_catalog.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
COVERAGE = ROOT / "docs" / "COVERAGE.md"
OUT = ROOT / "miniapp" / "catalog.json"

CATEGORY_FA = {
    "Image tools": "عکس",
    "PDF tools": "PDF",
    "Data tools": "داده",
    "Developer tools": "توسعه‌دهنده",
    "Text tools": "متن",
    "Design tools": "طراحی",
    "File tools": "فایل",
    "Utilities": "کاربردی",
    "Business tools": "کسب‌وکار",
    "Social media tools": "شبکه اجتماعی",
    "Privacy & security": "امنیت و حریم",
    "Media tools": "ویدیو و صدا",
}

# Tools the Mini App already runs fully on-device (first slice).
CLIENT_ENGINES = {
    "word-counter": "word-count", "character-counter": "word-count",
    "text-analyzer": "word-count", "reading-time": "word-count",
    "sentence-counter": "word-count", "paragraph-counter": "word-count",
    "line-counter": "word-count",
    "case-converter": "case", "camel-case": "case", "pascal-case": "case",
    "snake-case": "case", "kebab-case": "case", "constant-case": "case",
    "dot-case": "case", "path-case": "case", "lowercase": "case",
    "uppercase": "case", "title-case": "case", "sentence-case": "case",
    "slug-generator": "slug",
    "base64": "base64", "base64-decode": "base64",
    "json-formatter": "json", "json-minifier": "json",
    "json-validator": "json",
    "hash-generator": "hash", "file-hash": "hash",
    "color-tools": "color", "contrast-checker": "color",
    "percentage-calculator": "percent", "percentage-change": "percent",
    "unit-converter": "unit", "length-converter": "unit",
    "weight-converter": "unit", "temperature-converter": "unit",
    "speed-converter": "unit", "area-converter": "unit",
    "volume-converter": "unit", "bytes-converter": "unit",
    "image-compress": "image", "image-convert": "image",
    "image-resize": "image", "image-optimizer": "image",
    "jpg-to-png": "image", "png-to-jpg": "image", "jpg-to-webp": "image",
    "png-to-webp": "image", "webp-to-jpg": "image", "webp-to-png": "image",
    "bmp-to-png": "image", "gif-to-png": "image",
}

ROW = re.compile(
    r"^\| `([^`]+)` \| ([^|]+?) \| ([^|]+?) \| ([^|]+?) \| ([^|]+?) \|$"
)


def surface(status, client):
    if status == "implemented":
        return "both" if client else "worker"
    if status == "mini-app":
        return "miniapp"
    if status.startswith("excluded"):
        return "excluded"
    return "secure-local"


def previous_descs():
    """id -> desc from the current catalog.json (desc's only home)."""
    try:
        old = json.loads(OUT.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return {t["id"]: t["desc"] for t in old.get("tools", [])
            if t.get("id") and t.get("desc")}


def main():
    descs = previous_descs()
    category = None
    tools = []
    statuses = []
    for line in COVERAGE.read_text(encoding="utf-8").splitlines():
        head = re.match(r"^## (.+?)(?: tools)?$", line)
        if line.startswith("## ") and "Summary" not in line:
            category = line[3:].strip()
            continue
        m = ROW.match(line)
        if not m or not category:
            continue
        tool_id, title, _cls, _family, status = (g.strip() for g in m.groups())
        client = CLIENT_ENGINES.get(tool_id)
        tool = {
            "id": tool_id,
            "title": title,
            "category": category,
            "categoryFa": CATEGORY_FA.get(category, category),
        }
        if descs.get(tool_id):
            tool["desc"] = descs[tool_id]
        surf = surface(status, client)
        if surf != "worker":  # omitted surface == "worker" (see docstring)
            tool["surface"] = surf
        if client:  # omitted client == no on-device engine
            tool["client"] = client
        tools.append(tool)
        statuses.append(status)
    if len(tools) != 552:
        sys.exit(f"catalog must have 552 tools, got {len(tools)}")
    counts = {}
    for status in statuses:
        counts[status] = counts.get(status, 0) + 1
    OUT.write_text(json.dumps(
        {"version": 1, "total": len(tools), "counts": counts, "tools": tools},
        ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"wrote {OUT} total={len(tools)} counts={counts}")


if __name__ == "__main__":
    main()
