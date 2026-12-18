#!/usr/bin/env python3
"""Generate miniapp/catalog.json from docs/COVERAGE.md (single source of truth).

Each tool gets: id, title, category (en/fa), status, surface
(phone/worker/both/miniapp/excluded/secure-local), client engine if the
Mini App can already run it on-device, bot action and miniapp route.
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


def main():
    category = None
    tools = []
    for line in COVERAGE.read_text(encoding="utf-8").splitlines():
        head = re.match(r"^## (.+?)(?: tools)?$", line)
        if line.startswith("## ") and "Summary" not in line:
            category = line[3:].strip()
            continue
        m = ROW.match(line)
        if not m or not category:
            continue
        tool_id, title, _cls, family, status = (g.strip() for g in m.groups())
        client = CLIENT_ENGINES.get(tool_id)
        tools.append({
            "id": tool_id,
            "title": title,
            "category": category,
            "categoryFa": CATEGORY_FA.get(category, category),
            "family": family,
            "status": status,
            "surface": surface(status, client),
            "client": client,
            "botAction": f"/search {tool_id}",
            "route": f"#/tool/{tool_id}",
        })
    if len(tools) != 552:
        sys.exit(f"catalog must have 552 tools, got {len(tools)}")
    counts = {}
    for t in tools:
        counts[t["status"]] = counts.get(t["status"], 0) + 1
    OUT.write_text(json.dumps(
        {"version": 1, "total": len(tools), "counts": counts, "tools": tools},
        ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {OUT} total={len(tools)} counts={counts}")


if __name__ == "__main__":
    main()
