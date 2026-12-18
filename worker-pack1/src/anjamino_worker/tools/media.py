"""Video/audio tools via ffmpeg (argument lists only, never shell)."""
from __future__ import annotations
import json, shutil, subprocess
from pathlib import Path
from typing import Any
from ..contracts import JobContext, ToolOutcome
from ..errors import INVALID_INPUT, NO_IMPROVEMENT, PROCESSING_FAILED, UNSUPPORTED_FORMAT, WorkerError
from ..safety import enum_param, number_param

def _probe(path: Path) -> dict:
    if not shutil.which("ffprobe") or not shutil.which("ffmpeg"):
        raise WorkerError(PROCESSING_FAILED, "ابزار پردازش ویدیو روی ورکر در دسترس نیست.")
    p = subprocess.run(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(path)],
                       capture_output=True, text=True, timeout=60)
    if p.returncode != 0:
        raise WorkerError(INVALID_INPUT, "فایل رسانه‌ای معتبر نیست.")
    try: return json.loads(p.stdout)
    except Exception: raise WorkerError(INVALID_INPUT, "فایل رسانه‌ای معتبر نیست.")

def _has(info, kind): return any(s.get("codec_type")==kind for s in info.get("streams",[]))

def _run(ctx, args, suffix, name, mime, kind, message):
    tmp = ctx.new_temp(suffix)
    timeout = max(30, int(ctx.deadline - __import__("time").monotonic()))
    p = subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",*args,str(tmp)],
                       capture_output=True, text=True, timeout=timeout)
    if p.returncode != 0 or not tmp.is_file() or tmp.stat().st_size == 0:
        ctx.discard_temp(tmp)
        raise WorkerError(PROCESSING_FAILED, "پردازش رسانه انجام نشد؛ فایل رو بررسی کن و دوباره بفرست.")
    out = ctx.publish(tmp, name, mime, kind)
    return ToolOutcome(outputs=[out], details={"output_bytes": out.size_bytes}, message_fa=message)

def _src(ctx, kind):
    path = ctx.input_paths[0]; info = _probe(path)
    if not _has(info, kind):
        raise WorkerError(UNSUPPORTED_FORMAT, "این فایل اون نوع رسانه‌ای رو نداره.")
    return path, info

def _stem(ctx): return Path(ctx.input_paths[0].name).stem or "anjamino"

def video_extract_audio(ctx, params):
    path,_ = _src(ctx,"audio")
    fmt = enum_param(params,"format",["mp3","m4a","ogg","wav"],default="mp3")
    codec = {"mp3":["-codec:a","libmp3lame","-q:a","2"],"m4a":["-codec:a","aac","-b:a","192k"],
             "ogg":["-codec:a","libvorbis","-q:a","5"],"wav":["-codec:a","pcm_s16le"]}[fmt]
    mime = {"mp3":"audio/mpeg","m4a":"audio/mp4","ogg":"audio/ogg","wav":"audio/wav"}[fmt]
    return _run(ctx,["-i",str(path),"-vn",*codec],f".{fmt}",f"{_stem(ctx)}.{fmt}",mime,"audio","صدا جدا شد 🎵")

def video_compress(ctx, params):
    path,_ = _src(ctx,"video")
    crf = int(number_param(params,"crf",default=28,minimum=18,maximum=40))
    max_h = int(number_param(params,"max_height",default=720,minimum=144,maximum=2160))
    vf = f"scale='min(iw,1280)':'min(ih,{max_h})':force_original_aspect_ratio=decrease:force_divisible_by=2"
    outcome = _run(ctx,["-i",str(path),"-vf",vf,"-codec:v","libx264","-crf",str(crf),"-preset","medium",
                        "-codec:a","aac","-b:a","128k","-movflags","+faststart"],
                   ".mp4",f"{_stem(ctx)}-compressed.mp4","video/mp4","video","ویدیو فشرده شد 🎬")
    if outcome.outputs[0].size_bytes >= ctx.input_bytes:
        raise WorkerError(NO_IMPROVEMENT, "دیگه از این فشرده‌تر نمی‌شه رفیق.")
    return outcome

def video_convert(ctx, params):
    path,_ = _src(ctx,"video")
    fmt = enum_param(params,"format",["mp4","webm","mkv"],default="mp4")
    args = {"mp4":["-codec:v","libx264","-crf","20","-codec:a","aac","-movflags","+faststart"],
            "webm":["-codec:v","libvpx-vp9","-crf","32","-b:v","0","-codec:a","libopus"],
            "mkv":["-codec","copy"]}[fmt]
    mime = {"mp4":"video/mp4","webm":"video/webm","mkv":"video/x-matroska"}[fmt]
    return _run(ctx,["-i",str(path),*args],f".{fmt}",f"{_stem(ctx)}.{fmt}",mime,"video","تبدیل شد 🎬")

def _trim_args(params):
    start = number_param(params,"start_seconds",default=0,minimum=0,maximum=86400)
    duration = number_param(params,"duration_seconds",default=30,minimum=0.1,maximum=86400)
    return ["-ss",str(start),"-t",str(duration)]

def video_trim(ctx, params):
    path,_ = _src(ctx,"video")
    return _run(ctx,[*_trim_args(params),"-i",str(path),"-codec:v","libx264","-crf","20","-codec:a","aac","-movflags","+faststart"],
                ".mp4",f"{_stem(ctx)}-trimmed.mp4","video/mp4","video","برش خورد ✂️")

def video_gif(ctx, params):
    path,_ = _src(ctx,"video")
    duration = number_param(params,"duration_seconds",default=5,minimum=0.1,maximum=30)
    start = number_param(params,"start_seconds",default=0,minimum=0,maximum=86400)
    vf = "fps=12,scale='min(iw,480)':-2:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse"
    return _run(ctx,["-ss",str(start),"-t",str(duration),"-i",str(path),"-vf",vf,"-loop","0"],
                ".gif",f"{_stem(ctx)}.gif","image/gif","image","GIF ساخته شد 🎞")

def audio_convert(ctx, params):
    path,_ = _src(ctx,"audio")
    fmt = enum_param(params,"format",["mp3","m4a","ogg","wav","flac"],default="mp3")
    codec = {"mp3":["-codec:a","libmp3lame","-q:a","2"],"m4a":["-codec:a","aac","-b:a","192k"],
             "ogg":["-codec:a","libvorbis","-q:a","5"],"wav":["-codec:a","pcm_s16le"],"flac":["-codec:a","flac"]}[fmt]
    mime = {"mp3":"audio/mpeg","m4a":"audio/mp4","ogg":"audio/ogg","wav":"audio/wav","flac":"audio/flac"}[fmt]
    return _run(ctx,["-i",str(path),"-vn",*codec],f".{fmt}",f"{_stem(ctx)}.{fmt}",mime,"audio","تبدیل شد 🎵")

def audio_trim(ctx, params):
    path,_ = _src(ctx,"audio")
    return _run(ctx,[*_trim_args(params),"-i",str(path),"-codec:a","libmp3lame","-q:a","2"],
                ".mp3",f"{_stem(ctx)}-trimmed.mp3","audio/mpeg","audio","برش خورد ✂️")

def audio_normalize(ctx, params):
    path,_ = _src(ctx,"audio")
    return _run(ctx,["-i",str(path),"-vn","-af","loudnorm=I=-16:TP=-1.5:LRA=11","-codec:a","libmp3lame","-q:a","2"],
                ".mp3",f"{_stem(ctx)}-normalized.mp3","audio/mpeg","audio","صدا یکدست شد 🔊")
