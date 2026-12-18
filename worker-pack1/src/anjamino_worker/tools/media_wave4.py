"""Wave 4 media engines (ffmpeg) + two-file compare."""
from __future__ import annotations
import hashlib, math, subprocess, zipfile
from pathlib import Path
from ..contracts import ToolOutcome
from ..errors import INVALID_INPUT, PROCESSING_FAILED, UNSUPPORTED_FORMAT, WorkerError
from ..safety import enum_param, number_param, str_param
from .media import _probe, _has, _run, _src, _stem

FA = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
def fa(v): return str(v).translate(FA)
def _dur(info):
    try: return float(info.get("format", {}).get("duration") or 0)
    except Exception: return 0.0
def _report(ctx, name, text, message):
    tmp = ctx.new_temp(".txt"); tmp.write_text(text, encoding="utf-8")
    out = ctx.publish(tmp, name, "text/plain", "document")
    return ToolOutcome(outputs=[out], details={}, message_fa=message)

def _inspect(ctx, kind):
    path, info = _src(ctx, kind)
    fmt = info.get("format", {}); d = _dur(info)
    lines = [f"نام فایل: {path.name}", f"قالب: {fmt.get('format_long_name') or fmt.get('format_name') or 'نامشخص'}",
             f"مدت: {fa(f'{int(d//60)}:{int(d%60):02d}')}",
             f"حجم: {fa(round(path.stat().st_size/1024))} کیلوبایت",
             f"نرخ بیت کلی: {fa(round(int(fmt.get('bit_rate') or 0)/1000))} کیلوبیت/ثانیه", ""]
    for s in info.get("streams", []):
        t = s.get("codec_type")
        if t == "video":
            lines.append(f"🎬 ویدیو: {s.get('codec_name')} · {fa(s.get('width'))}×{fa(s.get('height'))} · {fa(s.get('avg_frame_rate'))} فریم/ثانیه")
        elif t == "audio":
            lines.append(f"🎵 صدا: {s.get('codec_name')} · {fa(s.get('sample_rate'))} هرتز · {fa(s.get('channels'))} کانال")
        else:
            lines.append(f"جریان {t}: {s.get('codec_name')}")
    return _report(ctx, f"{_stem(ctx)}-info.txt", "\n".join(lines), "بررسی انجام شد 🔍")

def video_inspect(ctx, params): return _inspect(ctx, "video")
def audio_inspect(ctx, params): return _inspect(ctx, "audio")

def video_crop(ctx, params):
    path, _ = _src(ctx, "video")
    mode = enum_param(params, "mode", ["square", "vertical", "wide", "center_half"], default="square")
    vf = {"square": "crop='min(iw,ih)':'min(iw,ih)'",
          "vertical": "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)'",
          "wide": "crop='min(iw,ih*16/9)':'min(ih,iw*9/16)'",
          "center_half": "crop=iw/2:ih/2"}[mode]
    return _run(ctx, ["-i", str(path), "-vf", vf + ",scale=trunc(iw/2)*2:trunc(ih/2)*2",
                      "-codec:v", "libx264", "-crf", "20", "-codec:a", "aac", "-movflags", "+faststart"],
                ".mp4", f"{_stem(ctx)}-cropped.mp4", "video/mp4", "video", "برش خورد ✂️")

def video_resize(ctx, params):
    path, _ = _src(ctx, "video")
    preset = enum_param(params, "preset", ["720", "1080", "480", "vertical", "square"], default="720")
    vf = {"720": "scale=-2:'min(ih,720)'", "1080": "scale=-2:'min(ih,1080)'",
          "480": "scale=-2:'min(ih,480)'",
          "vertical": "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
          "square": "scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080"}[preset]
    return _run(ctx, ["-i", str(path), "-vf", vf, "-codec:v", "libx264", "-crf", "21",
                      "-codec:a", "aac", "-movflags", "+faststart"],
                ".mp4", f"{_stem(ctx)}-{preset}.mp4", "video/mp4", "video", "اندازه عوض شد 📐")

def video_mute(ctx, params):
    path, _ = _src(ctx, "video")
    return _run(ctx, ["-i", str(path), "-codec:v", "copy", "-an", "-movflags", "+faststart"],
                ".mp4", f"{_stem(ctx)}-muted.mp4", "video/mp4", "video", "صدا حذف شد 🔇")

def video_rotate(ctx, params):
    path, _ = _src(ctx, "video")
    deg = int(number_param(params, "degrees", default=90, minimum=90, maximum=270))
    vf = {90: "transpose=1", 180: "hflip,vflip", 270: "transpose=2"}.get(deg, "transpose=1")
    return _run(ctx, ["-i", str(path), "-vf", vf, "-codec:v", "libx264", "-crf", "20",
                      "-codec:a", "aac", "-movflags", "+faststart"],
                ".mp4", f"{_stem(ctx)}-rotated.mp4", "video/mp4", "video", "چرخید 🔄")

def _atempo(factor):
    parts = []
    f = factor
    while f > 2.0: parts.append("atempo=2.0"); f /= 2.0
    while f < 0.5: parts.append("atempo=0.5"); f /= 0.5
    parts.append(f"atempo={f:.4f}")
    return ",".join(parts)

def video_speed(ctx, params):
    path, info = _src(ctx, "video")
    factor = number_param(params, "factor", default=1.5, minimum=0.25, maximum=4)
    args = ["-i", str(path), "-filter:v", f"setpts={1/factor:.4f}*PTS"]
    if _has(info, "audio"): args += ["-filter:a", _atempo(factor)]
    args += ["-codec:v", "libx264", "-crf", "20", "-codec:a", "aac", "-movflags", "+faststart"]
    return _run(ctx, args, ".mp4", f"{_stem(ctx)}-speed.mp4", "video/mp4", "video", "سرعت عوض شد ⏩")

def video_frames(ctx, params):
    path, info = _src(ctx, "video")
    count = int(number_param(params, "count", default=12, minimum=4, maximum=36))
    d = max(_dur(info), 0.1); fps = count / d
    cols = math.ceil(math.sqrt(count)); rows = math.ceil(count / cols)
    vf = f"fps={fps:.4f},scale=320:-2,tile={cols}x{rows}"
    return _run(ctx, ["-i", str(path), "-vf", vf, "-frames:v", "1", "-q:v", "3"],
                ".jpg", f"{_stem(ctx)}-frames.jpg", "image/jpeg", "image", "فریم‌ها آماده‌ان 🎞")

def gif_frames(ctx, params):
    path = ctx.input_paths[0]
    try:
        from PIL import Image, ImageSequence
        im = Image.open(path)
        frames = [f.convert("RGB").copy() for f in ImageSequence.Iterator(im)][:200]
    except Exception:
        raise WorkerError(INVALID_INPUT, "این فایل GIF معتبر نیست.")
    if not frames: raise WorkerError(INVALID_INPUT, "فریمی پیدا نشد.")
    tmp = ctx.new_temp(".zip")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
        for i, f in enumerate(frames, 1):
            import io; buf = io.BytesIO(); f.save(buf, "PNG")
            z.writestr(f"frame-{i:03d}.png", buf.getvalue())
    out = ctx.publish(tmp, f"{_stem(ctx)}-frames.zip", "application/zip", "document")
    return ToolOutcome(outputs=[out], details={"frames": len(frames)}, message_fa="فریم‌های GIF جدا شدن 🎞")

def audio_waveform(ctx, params):
    path, _ = _src(ctx, "audio")
    return _run(ctx, ["-i", str(path), "-filter_complex",
                      "[0:a]aformat=channel_layouts=mono,showwavespic=s=1600x400:colors=0x0B4F5C[v]",
                      "-map", "[v]", "-frames:v", "1"],
                ".png", f"{_stem(ctx)}-waveform.png", "image/png", "image", "موج صدا آماده‌ست 🌊")

def audio_spectrogram(ctx, params):
    path, _ = _src(ctx, "audio")
    return _run(ctx, ["-i", str(path), "-lavfi",
                      "showspectrumpic=s=1600x600:legend=disabled", "-frames:v", "1"],
                ".png", f"{_stem(ctx)}-spectrogram.png", "image/png", "image", "اسپکتروگرام آماده‌ست 📊")

def audio_volume_fade(ctx, params):
    path, info = _src(ctx, "audio")
    mode = enum_param(params, "mode", ["louder", "quieter", "fade_in", "fade_out", "fade_both"], default="louder")
    d = _dur(info)
    af = {"louder": "volume=6dB", "quieter": "volume=-6dB",
          "fade_in": "afade=t=in:st=0:d=2",
          "fade_out": f"afade=t=out:st={max(d-2,0):.2f}:d=2",
          "fade_both": f"afade=t=in:st=0:d=2,afade=t=out:st={max(d-2,0):.2f}:d=2"}[mode]
    return _run(ctx, ["-i", str(path), "-vn", "-af", af, "-codec:a", "libmp3lame", "-q:a", "2"],
                ".mp3", f"{_stem(ctx)}-volume.mp3", "audio/mpeg", "audio", "صدا تنظیم شد 🔊")

def audio_speed(ctx, params):
    path, _ = _src(ctx, "audio")
    mode = enum_param(params, "mode", ["tempo", "pitch_up", "pitch_down"], default="tempo")
    factor = number_param(params, "factor", default=1.25, minimum=0.5, maximum=2)
    if mode == "tempo": af = _atempo(factor)
    else:
        r = factor if mode == "pitch_up" else 1 / factor
        af = f"asetrate=44100*{r:.4f},aresample=44100,{_atempo(1/r)}"
    return _run(ctx, ["-i", str(path), "-vn", "-af", af, "-codec:a", "libmp3lame", "-q:a", "2"],
                ".mp3", f"{_stem(ctx)}-speed.mp3", "audio/mpeg", "audio", "سرعت صدا عوض شد ⏩")

def audio_reverse(ctx, params):
    path, _ = _src(ctx, "audio")
    return _run(ctx, ["-i", str(path), "-vn", "-af", "areverse", "-codec:a", "libmp3lame", "-q:a", "2"],
                ".mp3", f"{_stem(ctx)}-reversed.mp3", "audio/mpeg", "audio", "برعکس شد ↩️")

def audio_remove_silence(ctx, params):
    path, _ = _src(ctx, "audio")
    af = "silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse"
    return _run(ctx, ["-i", str(path), "-vn", "-af", af, "-codec:a", "libmp3lame", "-q:a", "2"],
                ".mp3", f"{_stem(ctx)}-nosilence.mp3", "audio/mpeg", "audio", "سکوت‌ها حذف شدن ✂️")

def audio_mono(ctx, params):
    path, _ = _src(ctx, "audio")
    return _run(ctx, ["-i", str(path), "-vn", "-ac", "1", "-codec:a", "libmp3lame", "-q:a", "2"],
                ".mp3", f"{_stem(ctx)}-mono.mp3", "audio/mpeg", "audio", "تک‌کاناله شد 🎵")

def audio_join(ctx, params):
    if len(ctx.input_paths) < 2:
        raise WorkerError(INVALID_INPUT, "برای چسباندن صدا، فایل دوم رو هم بفرست رفیق.")
    args = []
    for p in ctx.input_paths[:10]:
        if not _has(_probe(p), "audio"):
            raise WorkerError(UNSUPPORTED_FORMAT, "یکی از فایل‌ها صدا نداره.")
        args += ["-i", str(p)]
    n = min(len(ctx.input_paths), 10)
    filt = "".join(f"[{i}:a]" for i in range(n)) + f"concat=n={n}:v=0:a=1[out]"
    return _run(ctx, [*args, "-filter_complex", filt, "-map", "[out]",
                      "-codec:a", "libmp3lame", "-q:a", "2"],
                ".mp3", "anjamino-joined.mp3", "audio/mpeg", "audio", "صداها چسبیدن 🎵")

def audio_synth(ctx, params):
    kind = enum_param(params, "kind", ["tone", "noise", "sweep", "dtmf", "metronome", "binaural"], default="tone")
    dur = number_param(params, "duration_seconds", default=5, minimum=1, maximum=60)
    srcs = {
        "tone": [f"sine=frequency=440:duration={dur}"],
        "noise": [f"anoisesrc=duration={dur}:color=pink:amplitude=0.3"],
        "sweep": [f"sine=frequency=100:duration={dur},afreqshift=shift=0,aeval=val(0)*sin(2*PI*(100*t+490*t*t/{dur})):c=same"],
        "dtmf": [f"sine=frequency=697:duration={dur}", f"sine=frequency=1209:duration={dur}"],
        "metronome": [f"sine=frequency=1000:duration={dur},volume='if(lt(mod(t,1),0.05),1,0)':eval=frame"],
        "binaural": [f"sine=frequency=200:duration={dur}", f"sine=frequency=210:duration={dur}"],
    }[kind]
    args = []
    for s in srcs: args += ["-f", "lavfi", "-i", s]
    if len(srcs) == 2:
        filt = "[0:a][1:a]join=inputs=2:channel_layout=stereo[out]" if kind == "binaural" \
            else "[0:a][1:a]amix=inputs=2:duration=first[out]"
        args += ["-filter_complex", filt, "-map", "[out]"]
    args += ["-codec:a", "libmp3lame", "-q:a", "2"]
    return _run(ctx, args, ".mp3", f"anjamino-{kind}.mp3", "audio/mpeg", "audio", "صدا ساخته شد 🎵")

def file_compare(ctx, params):
    if len(ctx.input_paths) < 2:
        raise WorkerError(INVALID_INPUT, "برای مقایسه، فایل دوم رو هم بفرست رفیق.")
    a, b = ctx.input_paths[0], ctx.input_paths[1]
    def digest(p):
        h = hashlib.sha256()
        with p.open("rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""): h.update(chunk)
        return h.hexdigest()
    ha, hb = digest(a), digest(b)
    same = ha == hb
    lines = ["مقایسه دو فایل ⚖️", "",
             f"فایل اول: {a.name} · {fa(a.stat().st_size)} بایت",
             f"فایل دوم: {b.name} · {fa(b.stat().st_size)} بایت", "",
             "نتیجه: هر دو فایل دقیقاً یکی‌ان ✅" if same else "نتیجه: فایل‌ها با هم فرق دارن ❌",
             f"SHA-256 اول: {ha}", f"SHA-256 دوم: {hb}"]
    if not same:
        try:
            ta = a.read_text(encoding="utf-8", errors="strict").splitlines()
            tb = b.read_text(encoding="utf-8", errors="strict").splitlines()
            import difflib
            diff = list(difflib.unified_diff(ta, tb, lineterm=""))[:200]
            lines += ["", "تفاوت متن‌ها:", *diff]
        except Exception:
            pass
    return _report(ctx, "anjamino-compare.txt", "\n".join(lines),
                   "یکی‌ان ✅" if same else "با هم فرق دارن ⚖️")
