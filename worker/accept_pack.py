#!/usr/bin/env python3
"""Acceptance check for the externally built Anjamino worker pack.

Usage:
  python3 worker/accept_pack.py anjamino-worker-pack1.zip
  python3 worker/accept_pack.py anjamino-worker-pack1.zip --extract-to worker-pack1.staging
  python3 worker/accept_pack.py anjamino-worker-pack1.zip --extract-to worker-pack1.staging --run-tests

Static checks always run and never execute pack code. --run-tests executes
the pack's own test suite, so only use it after the static report is clean.
Secret-looking values are reported by file/line only, never printed.
"""
import argparse
import ast
import json
import re
import shutil
import stat
import subprocess
import sys
import zipfile
from pathlib import Path, PurePosixPath

EXPECTED_TOOLS = [
    "image.inspect", "image.compress", "image.convert", "image.resize",
    "image.transform", "image.strip_metadata", "image.watermark_text",
    "pdf.inspect", "pdf.compress", "pdf.merge", "pdf.split",
    "pdf.extract_text", "pdf.to_images", "pdf.rotate",
    "pdf.watermark_text", "pdf.encrypt", "pdf.decrypt",
    "pdf.remove_metadata",
    "file.inspect", "file.hash", "file.zip_create", "file.zip_list",
    "file.zip_extract", "file.rename",
    "qr.generate", "qr.scan",
]
REQUIRED_SUFFIXES = [
    "README.md", "requirements.txt", "pyproject.toml",
    "src/anjamino_worker/__init__.py", "src/anjamino_worker/__main__.py",
    "src/anjamino_worker/cli.py", "src/anjamino_worker/contracts.py",
    "src/anjamino_worker/errors.py", "src/anjamino_worker/safety.py",
    "src/anjamino_worker/registry.py",
    "src/anjamino_worker/tools/images.py",
    "src/anjamino_worker/tools/pdf.py",
    "src/anjamino_worker/tools/files.py",
    "src/anjamino_worker/tools/qr.py",
    "examples/job-image-compress.json", "examples/job-pdf-split.json",
    "examples/result-success.json", "examples/result-error.json",
]
MAX_FILES = 2000
MAX_TOTAL_BYTES = 200 * 1024 * 1024
MAX_RATIO = 200

# (label, pattern) — matches are findings, values are never echoed.
RED_FLAGS = [
    ("shell=True", re.compile(r"shell\s*=\s*True")),
    ("os.system/popen", re.compile(r"\bos\.(system|popen)\s*\(")),
    ("eval/exec", re.compile(r"(?<![\w.])(eval|exec)\s*\(")),
    ("network call", re.compile(
        r"\b(requests|httpx|urllib\.request|socket|aiohttp)\b")),
    ("telegram token shape", re.compile(r"\b\d{8,}:[A-Za-z0-9_-]{30,}\b")),
    ("private key block", re.compile(r"BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY")),
    ("TODO/placeholder", re.compile(r"\b(TODO|FIXME|NotImplementedError)\b")),
]


def check_zip(zf):
    problems, names = [], []
    total = 0
    for info in zf.infolist():
        name = info.filename
        if name.endswith("/"):
            continue
        names.append(name)
        total += info.file_size
        parts = PurePosixPath(name).parts
        if name.startswith("/") or ".." in parts or "\\" in name:
            problems.append(f"unsafe path in zip: {name}")
        mode = info.external_attr >> 16
        if stat.S_ISLNK(mode):
            problems.append(f"symlink in zip: {name}")
        if info.compress_size and info.file_size / info.compress_size > MAX_RATIO \
                and info.file_size > 1024 * 1024:
            problems.append(f"suspicious compression ratio: {name}")
    if len(names) > MAX_FILES:
        problems.append(f"too many files: {len(names)}")
    if total > MAX_TOTAL_BYTES:
        problems.append(f"uncompressed size too large: {total} bytes")
    return names, problems


def find_root(names):
    """Return the common top folder ('' if files sit at zip root)."""
    tops = {PurePosixPath(n).parts[0] for n in names if PurePosixPath(n).parts}
    if len(tops) == 1 and not any(
            n in REQUIRED_SUFFIXES for n in names):
        return next(iter(tops)) + "/"
    return ""


def static_scan(zf, names, root):
    problems, warnings = [], []
    rel = {n[len(root):] if n.startswith(root) else n: n for n in names}
    for suffix in REQUIRED_SUFFIXES:
        if suffix not in rel:
            problems.append(f"missing required file: {suffix}")
    if not any(n.startswith("tests/test_") and n.endswith(".py") for n in rel):
        problems.append("no tests/test_*.py files")

    tool_hits = set()
    for rel_name, zip_name in sorted(rel.items()):
        if not rel_name.endswith((".py", ".txt", ".toml", ".md", ".json")):
            continue
        try:
            text = zf.read(zip_name).decode("utf-8", "replace")
        except Exception as exc:  # unreadable entry
            problems.append(f"unreadable {rel_name}: {type(exc).__name__}")
            continue
        for tool in EXPECTED_TOOLS:
            if tool in text:
                tool_hits.add(tool)
        if rel_name.endswith(".py"):
            try:
                ast.parse(text, filename=rel_name)
            except SyntaxError as exc:
                problems.append(f"syntax error {rel_name}:{exc.lineno}")
            for label, pattern in RED_FLAGS:
                for m in pattern.finditer(text):
                    line = text.count("\n", 0, m.start()) + 1
                    bucket = warnings if label == "TODO/placeholder" else problems
                    bucket.append(f"{label} at {rel_name}:{line}")
        if rel_name == "requirements.txt":
            for i, raw in enumerate(text.splitlines(), 1):
                line = raw.strip()
                if line and not line.startswith(("#", "-")) and "==" not in line:
                    warnings.append(f"unpinned requirement line {i}: {line}")
        if rel_name.startswith("examples/") and rel_name.endswith(".json"):
            try:
                json.loads(text)
            except json.JSONDecodeError:
                problems.append(f"invalid JSON example: {rel_name}")

    missing_tools = [t for t in EXPECTED_TOOLS if t not in tool_hits]
    if missing_tools:
        problems.append("tool ids not found anywhere: " + ", ".join(missing_tools))
    return problems, warnings, len(tool_hits)


def extract(zf, names, root, dest):
    dest = Path(dest)
    if dest.exists() and any(dest.iterdir()):
        raise SystemExit(f"refusing to extract into non-empty dir: {dest}")
    dest.mkdir(parents=True, exist_ok=True)
    base = dest.resolve()
    for name in names:
        rel_name = name[len(root):] if name.startswith(root) else name
        target = (base / rel_name).resolve()
        if base not in target.parents and target != base:
            raise SystemExit(f"unsafe extraction path: {name}")
        target.parent.mkdir(parents=True, exist_ok=True)
        with zf.open(name) as src, target.open("wb") as fh:
            shutil.copyfileobj(src, fh)
    return dest


def run_tests(dest):
    env_note = "using current interpreter; install requirements in a venv first if imports fail"
    print(f"running pack tests ({env_note})")
    proc = subprocess.run(
        [sys.executable, "-m", "pytest", "-q", "tests"],
        cwd=dest, capture_output=True, text=True, timeout=1800,
        env={**__import__("os").environ,
             "PYTHONPATH": str((Path(dest) / "src").resolve())})
    tail = (proc.stdout + proc.stderr).strip().splitlines()[-15:]
    print("\n".join(tail))
    return proc.returncode == 0


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("zip_path")
    ap.add_argument("--extract-to", help="extract here after static checks pass")
    ap.add_argument("--run-tests", action="store_true",
                    help="also run the pack test suite (executes pack code)")
    args = ap.parse_args()

    with zipfile.ZipFile(args.zip_path) as zf:
        names, problems = check_zip(zf)
        root = find_root(names)
        p2, warnings, tool_count = static_scan(zf, names, root)
        problems += p2
        print(f"files: {len(names)}  root: {root or '(zip root)'}  "
              f"tool ids found: {tool_count}/{len(EXPECTED_TOOLS)}")
        for w in warnings:
            print(f"WARN  {w}")
        for p in problems:
            print(f"FAIL  {p}")
        if problems:
            print("static acceptance: FAILED — do not wire this pack in yet")
            return 1
        print("static acceptance: OK")
        if args.extract_to:
            dest = extract(zf, names, root, args.extract_to)
            print(f"extracted to {dest}")
            if args.run_tests and not run_tests(dest):
                print("pack tests: FAILED")
                return 1
            if args.run_tests:
                print("pack tests: OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
