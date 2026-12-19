#!/usr/bin/env python3
"""Anjamino VM worker runner.

Polls the Serverless gateway queue, downloads the input in chunks, runs the
external worker pack (anjamino_worker CLI contract), uploads outputs back in
chunks, and completes/fails the job. Secrets live only in locked files and
are never logged.
"""
import asyncio
import base64
import json
import logging
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
APP_ID = os.environ.get("APP_ID", "app9169014267")
POLL_SECONDS = int(os.environ.get("POLL_SECONDS", "20"))
HELPER = Path(os.environ.get(
    "TGCLOUD_HELPER",
    "/home/hatch/workspace/custom-connectors/custom.tgcloud-anjamino/bin/tgcloud.py"))
SECRET_FILE = Path(os.environ.get("WORKER_SECRET_FILE", HERE / ".worker-secret"))
PACK_DIR = Path(os.environ.get("ANJAMINO_PACK_DIR", ROOT / "worker-pack1"))
DATA_DIR = Path(os.environ.get("DATA_DIR", HERE / "data"))
CHUNK = 768 * 1024
DOWNLOAD_LIMIT = 20 * 1024 * 1024
UPLOAD_LIMIT = 50 * 1024 * 1024
MAX_FILE_SIZE = 2 * 1024 ** 3
# MTProto (large files): api_id/api_hash reuse the owner's existing locked
# config; Anjamino keeps its OWN bot-token file and session, fully separate
# from the compression bot. Values are never logged or printed.
MTPROTO_CREDS_CANDIDATES = [
    Path(os.environ["MTPROTO_CREDS_FILE"])] if os.environ.get("MTPROTO_CREDS_FILE") else [
    HERE / ".mtproto-credentials.json",
    Path.home() / "workspace/proactivity/compress-bot/vm-worker/.mtproto-credentials.json",
]
BOT_TOKEN_FILE = Path(os.environ.get("ANJAMINO_BOT_TOKEN_FILE", HERE / ".bot-token"))
MTPROTO_SESSION = Path(os.environ.get("MTPROTO_SESSION", HERE / ".mtproto-session"))

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("anjamino-worker")

SOURCES = None
SOURCES_MTIME = None


def load_sources():
    global SOURCES, SOURCES_MTIME
    root = ROOT / "tgcloud"
    modules = ["schema", "lib/catalog", "lib/ui", "lib/handoff", "endpoints/worker"]
    mtimes = {m: (root / f"{m}.js").stat().st_mtime for m in modules}
    if SOURCES is None or mtimes != SOURCES_MTIME:
        SOURCES = {m: (root / f"{m}.js").read_text(encoding="utf-8") for m in modules}
        SOURCES_MTIME = mtimes
    return SOURCES


def serverless(action, timeout=120, **payload):
    secret = SECRET_FILE.read_text(encoding="utf-8").strip()
    args = {"secret": secret, "action": action, **payload}
    last = None
    for attempt in range(5):
        try:
            with tempfile.TemporaryDirectory() as tmp:
                sources_file = Path(tmp) / "sources.json"
                args_file = Path(tmp) / "args.json"
                sources_file.write_text(json.dumps(load_sources()), encoding="utf-8")
                args_file.write_text(json.dumps(args), encoding="utf-8")
                proc = subprocess.run(
                    [sys.executable, str(HELPER), "run", "--app-id", APP_ID,
                     "--module", "endpoints/worker",
                     "--sources-file", str(sources_file),
                     "--args-file", str(args_file),
                     "--timeout", str(timeout)],
                    capture_output=True, text=True, timeout=timeout + 30)
            if proc.returncode != 0:
                raise RuntimeError(proc.stderr.strip()[-400:])
            data = json.loads(proc.stdout)
            result = data.get("result", data)
            if isinstance(result, dict) and "result" in result and "log" in result:
                result = result["result"]
            return result
        except Exception as exc:  # retry with backoff; 429s happen on manage/run
            last = exc
            time.sleep(2 * (attempt + 1) ** 2)
    raise RuntimeError(f"serverless {action} failed: {last}")


def download(job, dest: Path, input_index=0):
    offset = 0
    with dest.open("wb") as fh:
        while True:
            part = serverless("download_chunk", job_id=job["id"], offset=offset,
                              input_index=input_index)
            data = base64.b64decode(part["data_b64"])
            fh.write(data)
            offset += len(data)
            if part.get("eof") or not data:
                break
    return offset


def _mtproto_proxy():
    from urllib.parse import urlparse, unquote
    raw = (os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
           or os.environ.get("ALL_PROXY") or os.environ.get("all_proxy"))
    if not raw:
        return None
    u = urlparse(raw)
    if not u.hostname or not u.port:
        return None
    kind = "socks5" if u.scheme.startswith("socks") else "http"
    return (kind, u.hostname, u.port, True,
            unquote(u.username) if u.username else None,
            unquote(u.password) if u.password else None)


def _mtproto_client():
    from telethon import TelegramClient
    creds_file = next((c for c in MTPROTO_CREDS_CANDIDATES if c.exists()), None)
    if creds_file is None or not BOT_TOKEN_FILE.exists():
        raise RuntimeError("مسیر فایل بزرگ هنوز کامل وصل نشده رفیق؛ کمی بعد دوباره بفرست.")
    creds = json.loads(creds_file.read_text(encoding="utf-8"))
    return TelegramClient(str(MTPROTO_SESSION), int(creds["api_id"]),
                          str(creds["api_hash"]), proxy=_mtproto_proxy())


def _lock_session_files():
    for p in (MTPROTO_SESSION, Path(str(MTPROTO_SESSION) + ".session"),
              Path(str(MTPROTO_SESSION) + ".session-journal")):
        try:
            if p.exists():
                p.chmod(0o600)
        except OSError:
            pass


async def _mtproto_run(coro_fn):
    client = _mtproto_client()
    token = BOT_TOKEN_FILE.read_text(encoding="utf-8").strip()
    try:
        await client.start(bot_token=token)
        _lock_session_files()
        return await coro_fn(client)
    finally:
        _lock_session_files()
        await client.disconnect()


def download_mtproto(job, meta, dest: Path):
    chat_id = meta.get("chat_id") or job.get("chat_id")
    message_id = meta.get("source_message_id")
    if not chat_id or not message_id:
        raise RuntimeError("پیام فایل اصلی پیدا نشد؛ دوباره بفرستش رفیق.")
    last = [0]
    def progress(cur, total):
        pct = int(cur * 100 / total) if total else 0
        if pct - last[0] >= 10:
            last[0] = pct
            report(job, "downloading", 10 + pct // 10)
    async def _dl(client):
        msg = await client.get_messages(chat_id, ids=message_id)
        if msg is None or not getattr(msg, "media", None):
            raise RuntimeError("پیام فایل اصلی پیدا نشد؛ دوباره بفرستش رفیق.")
        result = await client.download_media(msg, file=str(dest),
                                             progress_callback=progress)
        if not result:
            raise RuntimeError("دانلود فایل بزرگ ناتمام ماند رفیق؛ دوباره تلاش کن.")
    asyncio.run(_mtproto_run(_dl))
    if not dest.exists() or dest.stat().st_size == 0:
        raise RuntimeError("دانلود فایل بزرگ ناتمام ماند رفیق؛ دوباره تلاش کن.")
    return dest.stat().st_size


def upload_mtproto(job, path: Path, caption: str):
    last = [0]
    def progress(cur, total):
        pct = int(cur * 100 / total) if total else 0
        if pct - last[0] >= 10:
            last[0] = pct
            report(job, "uploading", 85 + pct // 10)
    async def _up(client):
        msg = await client.send_file(
            job["chat_id"], str(path), caption=caption,
            supports_streaming=path.suffix.lower() == ".mp4",
            progress_callback=progress)
        return getattr(msg, "id", None)
    message_id = asyncio.run(_mtproto_run(_up))
    serverless("register_output", job_id=job["id"], message_id=message_id,
               name=path.name, size=path.stat().st_size, caption=caption)
    return message_id


def upload(job, path: Path, caption: str):
    size = path.stat().st_size
    if size > MAX_FILE_SIZE:
        raise RuntimeError("خروجی بالای ۲ گیگه رفیق؛ نمی‌تونم بفرستمش.")
    if size > UPLOAD_LIMIT:
        return upload_mtproto(job, path, caption)
    total_chunks = max(1, (size + CHUNK - 1) // CHUNK)
    with path.open("rb") as fh:
        for idx in range(total_chunks):
            data = fh.read(CHUNK)
            serverless("upload_chunk", job_id=job["id"], idx=idx,
                       data_b64=base64.b64encode(data).decode())
    serverless("upload_finish", job_id=job["id"], total_chunks=total_chunks,
               size=size, name=path.name, caption=caption)


def report(job, stage, percent):
    try:
        serverless("status", job_id=job["id"], stage=stage, percent=percent)
    except Exception:
        pass  # progress is best-effort, never blocks the job


def process(job):
    job_dir = DATA_DIR / f"job-{job['id']}"
    out_dir = job_dir / "out"
    job_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(exist_ok=True)
    try:
        input_paths = []
        report(job, "downloading", 20)
        for index, key in enumerate(("input", "input2")):
            meta = job.get(key) or {}
            if meta.get("file_id") or meta.get("source_message_id"):
                size = int(meta.get("file_size") or 0)
                if size > MAX_FILE_SIZE:
                    raise RuntimeError("فایل بالای ۲ گیگه رفیق؛ نمی‌تونم بگیرمش.")
                name = Path(meta.get("file_name") or f"input{index}").name
                dest = job_dir / (name if index == 0 else f"second-{name}")
                if size > DOWNLOAD_LIMIT or not meta.get("file_id"):
                    download_mtproto(job, meta, dest)
                else:
                    download(job, dest, input_index=index)
                input_paths.append(str(dest.resolve()))
            elif meta.get("text_value") is not None and index == 0:
                dest = job_dir / "input.txt"
                dest.write_text(meta["text_value"], encoding="utf-8")
                input_paths.append(str(dest.resolve()))
        report(job, "processing", 45)

        job_json = {
            "job_id": job["id"],
            "tool_id": job["tool_id"],
            "input_paths": input_paths,
            "params": job.get("params") or {},
            "limits": {
                "max_input_bytes": 2 * 1024 ** 3,
                "max_pixels": 100_000_000,
                "max_pdf_pages": 1000,
                "timeout_seconds": 900,
            },
        }
        job_file = job_dir / "job.json"
        job_file.write_text(json.dumps(job_json), encoding="utf-8")
        env = dict(os.environ)
        env["PYTHONPATH"] = str(PACK_DIR / "src")
        report(job, "processing", 60)
        proc = subprocess.run(
            [sys.executable, "-m", "anjamino_worker", "run",
             "--job", str(job_file), "--out-dir", str(out_dir)],
            capture_output=True, text=True, timeout=960, env=env)
        result_file = out_dir / "result.json"
        if not result_file.exists():
            raise RuntimeError(f"worker produced no result.json: {proc.stderr[-300:]}")
        result = json.loads(result_file.read_text(encoding="utf-8"))
        if not result.get("ok"):
            serverless("fail", job_id=job["id"],
                       error_code=result.get("error_code", "FAILED"),
                       message_fa=result.get("message_fa", "نشد رفیق؛ دوباره بفرست."))
            return
        caption = result.get("message_fa", "انجام شد ✅")
        out_base = out_dir.resolve()
        for output in result.get("outputs", []):
            out_path = (out_base / output["path"]).resolve()
            if out_base not in out_path.parents or not out_path.is_file():
                raise RuntimeError("worker returned an output outside out-dir")
            upload(job, out_path, caption)
        serverless("complete", job_id=job["id"], message_fa=caption)
    finally:
        shutil.rmtree(job_dir, ignore_errors=True)


def main():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    boot = True
    log.info("anjamino worker runner up; pack=%s", PACK_DIR)
    while True:
        try:
            claimed = serverless("claim", boot=boot)
            boot = False
            job = claimed.get("job") if isinstance(claimed, dict) else None
            if not job:
                time.sleep(POLL_SECONDS)
                continue
            log.info("job %s tool %s", job["id"], job["tool_id"])
            try:
                process(job)
            except Exception as exc:
                log.exception("job %s failed", job["id"])
                try:
                    serverless("fail", job_id=job["id"], error_code="PROCESSING_FAILED",
                               message_fa="پردازش نشد رفیق؛ دوباره بفرست.")
                except Exception:
                    log.exception("fail report also failed for job %s", job["id"])
        except Exception:
            log.exception("poll failed")
            time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
