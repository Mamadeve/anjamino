import json, subprocess, sys
from pathlib import Path

def _make_video(path: Path):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-f","lavfi","-i","testsrc=duration=2:size=320x240:rate=10",
        "-f","lavfi","-i","sine=frequency=440:duration=2",
        "-shortest","-c:v","libx264","-c:a","aac",str(path)], check=True)

def _run(tmp_path, tool_id, src, params=None):
    out = tmp_path/"out"; out.mkdir(exist_ok=True)
    job = tmp_path/"job.json"
    job.write_text(json.dumps({"job_id":1,"tool_id":tool_id,
        "input_paths":[str(src)],"params":params or {},
        "limits":{"timeout_seconds":120}}))
    proc = subprocess.run([sys.executable,"-m","anjamino_worker","run",
        "--job",str(job),"--out-dir",str(out)],
        capture_output=True, text=True,
        env={"PYTHONPATH":str(Path(__file__).parents[1]/"src"),"PATH":"/usr/bin:/bin"})
    return proc, json.loads((out/"result.json").read_text())

def test_extract_audio(tmp_path):
    src = tmp_path/"in.mp4"; _make_video(src)
    proc, result = _run(tmp_path, "video.extract_audio", src)
    assert proc.returncode == 0 and result["ok"]
    assert result["outputs"][0]["name"].endswith(".mp3")

def test_video_gif_and_audio_convert(tmp_path):
    src = tmp_path/"in.mp4"; _make_video(src)
    proc, result = _run(tmp_path, "video.gif", src)
    assert result["ok"] and result["outputs"][0]["name"].endswith(".gif")
