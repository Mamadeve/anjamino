import json, subprocess, sys
from pathlib import Path

def _video(path):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-f","lavfi","-i","testsrc=duration=2:size=320x240:rate=10",
        "-f","lavfi","-i","sine=frequency=440:duration=2",
        "-shortest","-c:v","libx264","-c:a","aac",str(path)], check=True)

def _audio(path, freq=440):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-f","lavfi","-i",f"sine=frequency={freq}:duration=2",
        "-c:a","libmp3lame",str(path)], check=True)

def _run(tmp_path, tool_id, srcs, params=None):
    if not isinstance(srcs, list): srcs = [srcs]
    out = tmp_path/"out"; out.mkdir(exist_ok=True)
    job = tmp_path/"job.json"
    job.write_text(json.dumps({"job_id":1,"tool_id":tool_id,
        "input_paths":[str(s) for s in srcs],"params":params or {},
        "limits":{"timeout_seconds":120}}))
    proc = subprocess.run([sys.executable,"-m","anjamino_worker","run",
        "--job",str(job),"--out-dir",str(out)], capture_output=True, text=True,
        env={"PYTHONPATH":str(Path(__file__).parents[1]/"src"),"PATH":"/usr/bin:/bin"})
    return proc, json.loads((out/"result.json").read_text())

def test_video_wave4(tmp_path):
    src = tmp_path/"in.mp4"; _video(src)
    for tool, params in [("video.crop",{"mode":"square"}),("video.resize",{"preset":"vertical"}),
                         ("video.mute",{}),("video.rotate",{"degrees":90}),
                         ("video.speed",{"factor":2}),("video.frames",{"count":12}),
                         ("video.inspect",{})]:
        proc, result = _run(tmp_path, tool, src, params)
        assert result["ok"], (tool, result)
        assert result["outputs"]

def test_audio_wave4(tmp_path):
    src = tmp_path/"in.mp3"; _audio(src)
    for tool, params in [("audio.inspect",{}),("audio.waveform",{}),("audio.spectrogram",{}),
                         ("audio.volume_fade",{"mode":"fade_both"}),
                         ("audio.speed",{"mode":"pitch_up","factor":1.25}),
                         ("audio.reverse",{}),("audio.remove_silence",{}),("audio.mono",{})]:
        proc, result = _run(tmp_path, tool, src, params)
        assert result["ok"], (tool, result)

def test_audio_join_and_synth(tmp_path):
    a = tmp_path/"a.mp3"; b = tmp_path/"b.mp3"; _audio(a, 440); _audio(b, 660)
    proc, result = _run(tmp_path, "audio.join", [a, b])
    assert result["ok"], result
    for kind in ["tone","noise","sweep","dtmf","metronome","binaural"]:
        proc, result = _run(tmp_path, "audio.synth", [], {"kind":kind,"duration_seconds":2})
        assert result["ok"], (kind, result)

def test_gif_frames_and_file_compare(tmp_path):
    from PIL import Image
    gif = tmp_path/"in.gif"
    frames = [Image.new("RGB",(40,40),c) for c in ["red","green","blue"]]
    frames[0].save(gif, save_all=True, append_images=frames[1:], duration=100, loop=0)
    proc, result = _run(tmp_path, "gif.frames", gif)
    assert result["ok"] and result["outputs"][0]["name"].endswith(".zip")
    a = tmp_path/"a.txt"; b = tmp_path/"b.txt"
    a.write_text("سلام\nدنیا\n"); b.write_text("سلام\nرفیق\n")
    proc, result = _run(tmp_path, "file.compare", [a, b])
    assert result["ok"], result
    proc, result = _run(tmp_path, "file.compare", [a, a])
    assert result["ok"]
