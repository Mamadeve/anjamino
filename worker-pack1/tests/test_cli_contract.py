from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

from anjamino_worker.contracts import ToolOutcome
from anjamino_worker.registry import TOOLS, ToolSpec, execute_job_payload

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
EXAMPLES = ROOT / "examples"

FULL_LIMITS = {
    "max_input_bytes": 2147483648,
    "max_pixels": 100000000,
    "max_pdf_pages": 1000,
    "timeout_seconds": 900,
}

EXPECTED_TOOL_IDS = {
    "file.compare",
    "gif.frames",
    "audio.synth",
    "audio.join",
    "audio.mono",
    "audio.remove_silence",
    "audio.reverse",
    "audio.speed",
    "audio.volume_fade",
    "audio.spectrogram",
    "audio.waveform",
    "audio.inspect",
    "video.inspect",
    "video.frames",
    "video.speed",
    "video.rotate",
    "video.mute",
    "video.resize",
    "video.crop",
    "audio.convert",
    "audio.normalize",
    "audio.trim",
    "data.chart",
    "data.clean",
    "data.convert",
    "design.svg",
    "file.hash",
    "file.inspect",
    "file.rename",
    "file.zip_create",
    "file.zip_extract",
    "file.zip_list",
    "image.ascii",
    "image.background_remove",
    "image.border_frame",
    "image.color_blindness",
    "image.combine",
    "image.compare",
    "image.compress",
    "image.convert",
    "image.effects",
    "image.favicon_icons",
    "image.inspect",
    "image.meme_caption",
    "image.mockup",
    "image.palette",
    "image.placeholder",
    "image.resize",
    "image.split_grid",
    "image.strip_metadata",
    "image.transform",
    "image.watermark_text",
    "pdf.add_date",
    "pdf.compress",
    "pdf.decrypt",
    "pdf.encrypt",
    "pdf.extract_text",
    "pdf.inspect",
    "pdf.merge",
    "pdf.remove_metadata",
    "pdf.rotate",
    "pdf.split",
    "pdf.to_images",
    "pdf.bates",
    "pdf.booklet",
    "pdf.change_password",
    "pdf.compare",
    "pdf.crop_margins",
    "pdf.flatten",
    "pdf.from_images",
    "pdf.from_text",
    "pdf.header_footer",
    "pdf.inspect_plus",
    "pdf.interleave",
    "pdf.n_up",
    "pdf.office_to_pdf",
    "pdf.organize",
    "pdf.page_numbers",
    "pdf.redact",
    "pdf.restrict",
    "pdf.to_html",
    "pdf.watermark_text",
    "qr.generate",
    "qr.scan",
    "social.resize",
    "video.compress",
    "video.convert",
    "video.extract_audio",
    "video.gif",
    "video.trim",
    "file.zip_browse",
    "file.duplicate_finder",
    "file.hex_view",
    "file.batch_rename_zip",
    "data.analyze",
    "data.transform",
    "data.json_tools",
    "business.documents",
    "security.text_redact",
    "qr.wifi_vcard",
    "barcode.generate",
    "image.contact_sheet",
    "code.to_image",
    "image.redact", "image.watermark_remove", "image.sprite_sheet",
    "pdf.sign", "pdf.watermark_remove", "pdf.extract_images", "pdf.presentation",
    "design.font_inspect", "design.noise_texture", "design.pattern_image",
}


def make_gradient_jpg(path: Path, size: tuple[int, int] = (360, 240), quality: int = 95) -> Path:
    width, height = size
    image = Image.new("RGB", size)
    pixels = image.load()
    for y in range(height):
        for x in range(width):
            pixels[x, y] = (
                int(30 + 200 * x / (width - 1)),
                int(40 + 180 * y / (height - 1)),
                int(90 + 120 * ((x + 2 * y) % 255) / 255),
            )
    draw = ImageDraw.Draw(image)
    draw.rectangle((20, 20, width // 2, height // 2), fill=(230, 70, 50))
    image.save(path, format="JPEG", quality=quality)
    return path


def write_job(path: Path, payload: dict) -> Path:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def job_payload(tool_id: str, inputs: list[Path], params: dict | None = None, limits: dict | None = None) -> dict:
    return {
        "job_id": 123,
        "tool_id": tool_id,
        "input_paths": [str(path) for path in inputs],
        "params": params or {},
        "limits": limits if limits is not None else dict(FULL_LIMITS),
    }


def run_cli(job_path: Path, out_dir: Path) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    existing = env.get("PYTHONPATH")
    env["PYTHONPATH"] = str(SRC) + (os.pathsep + existing if existing else "")
    env["PYTHONUTF8"] = "1"
    return subprocess.run(
        [sys.executable, "-m", "anjamino_worker", "run", "--job", str(job_path), "--out-dir", str(out_dir)],
        cwd=str(ROOT),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=120,
        check=False,
    )


def test_cli_success_contract_stdout_equals_result_json(tmp_path: Path) -> None:
    source = make_gradient_jpg(tmp_path / "input.jpg", quality=96)
    job_path = write_job(
        tmp_path / "job.json",
        job_payload("image.compress", [source], {"quality": 60, "format": "jpeg"}),
    )
    out_dir = tmp_path / "new-out-dir"
    completed = run_cli(job_path, out_dir)
    assert completed.returncode == 0, completed.stderr
    result_path = out_dir / "result.json"
    assert result_path.is_file()
    result_text = result_path.read_text(encoding="utf-8")
    assert completed.stdout == result_text
    result = json.loads(completed.stdout)
    assert result == json.loads(result_text)
    assert "Traceback" not in completed.stdout
    assert "Traceback" not in completed.stderr

    assert result["ok"] is True
    assert result["job_id"] == 123
    assert result["tool_id"] == "image.compress"
    assert result["message_fa"] == "انجام شد ✅"
    assert isinstance(result["outputs"], list) and len(result["outputs"]) == 1
    output = result["outputs"][0]
    assert set(output) == {"path", "name", "mime_type", "size_bytes", "kind"}
    assert output["path"] == output["name"] == "input-compressed.jpg"
    assert output["mime_type"] == "image/jpeg"
    assert output["kind"] == "image"
    output_file = out_dir / output["path"]
    assert output_file.is_file()
    assert output["size_bytes"] == output_file.stat().st_size
    assert output["size_bytes"] < source.stat().st_size

    report = result["report"]
    assert set(report) == {"input_bytes", "output_bytes", "saved_percent", "details"}
    assert report["input_bytes"] == source.stat().st_size
    assert report["output_bytes"] == output["size_bytes"]
    expected_saved = round((report["input_bytes"] - report["output_bytes"]) / report["input_bytes"] * 100, 2)
    assert report["saved_percent"] == expected_saved
    assert report["details"]["quality"] == 60
    assert report["details"]["output_bytes"] == output["size_bytes"]


def test_cli_error_contract_exit_code_and_no_traceback(tmp_path: Path) -> None:
    missing_input = tmp_path / "missing.jpg"
    job_path = write_job(
        tmp_path / "job-missing-input.json",
        job_payload("image.compress", [missing_input], {"quality": 70}),
    )
    out_dir = tmp_path / "error-out"
    completed = run_cli(job_path, out_dir)
    assert completed.returncode == 1
    result = json.loads(completed.stdout)
    result_text = (out_dir / "result.json").read_text(encoding="utf-8")
    assert completed.stdout == result_text
    assert result == json.loads(result_text)
    assert set(result) == {"ok", "job_id", "tool_id", "error_code", "message_fa", "details"}
    assert result["ok"] is False
    assert result["job_id"] == 123
    assert result["tool_id"] == "image.compress"
    assert result["error_code"] == "INVALID_INPUT"
    assert result["message_fa"]
    assert isinstance(result["details"], dict)
    assert "Traceback" not in completed.stdout
    assert "Traceback" not in completed.stderr
    assert sorted(path.name for path in out_dir.iterdir()) == ["result.json"]


def test_cli_malformed_missing_job_and_unknown_tool(tmp_path: Path) -> None:
    malformed = tmp_path / "malformed.json"
    malformed.write_text("{not valid json", encoding="utf-8")
    completed = run_cli(malformed, tmp_path / "malformed-out")
    assert completed.returncode == 1
    result = json.loads(completed.stdout)
    assert result["ok"] is False
    assert result["job_id"] is None
    assert result["tool_id"] == ""
    assert result["error_code"] == "INVALID_INPUT"
    assert json.loads((tmp_path / "malformed-out" / "result.json").read_text(encoding="utf-8")) == result

    missing_job = run_cli(tmp_path / "no-such-job.json", tmp_path / "missing-job-out")
    assert missing_job.returncode == 1
    missing_result = json.loads(missing_job.stdout)
    assert missing_result["error_code"] == "INVALID_INPUT"
    assert missing_result["details"]["reason"] == "job_file_not_found"

    source = make_gradient_jpg(tmp_path / "input.jpg")
    unknown_job = write_job(tmp_path / "unknown.json", job_payload("image.not_real", [source]))
    unknown = run_cli(unknown_job, tmp_path / "unknown-out")
    assert unknown.returncode == 1
    unknown_result = json.loads(unknown.stdout)
    assert unknown_result["ok"] is False
    assert unknown_result["tool_id"] == "image.not_real"
    assert unknown_result["error_code"] == "UNSUPPORTED_FORMAT"


def test_cli_no_improvement_returns_error_and_writes_no_output(tmp_path: Path) -> None:
    source = tmp_path / "tiny.png"
    Image.new("RGB", (32, 32), (15, 25, 35)).save(source, format="PNG", optimize=True)
    job_path = write_job(
        tmp_path / "job.json",
        job_payload("image.compress", [source], {"format": "png", "quality": 100}),
    )
    out_dir = tmp_path / "no-improvement-out"
    completed = run_cli(job_path, out_dir)
    assert completed.returncode == 1
    result = json.loads(completed.stdout)
    assert result["ok"] is False
    assert result["error_code"] == "NO_IMPROVEMENT"
    assert result["message_fa"]
    assert completed.stdout == (out_dir / "result.json").read_text(encoding="utf-8")
    assert sorted(path.name for path in out_dir.iterdir()) == ["result.json"]


def test_cli_collision_free_outputs_persian_filename_and_unescaped_stdout(tmp_path: Path) -> None:
    source = make_gradient_jpg(tmp_path / "عکس-پاییز.jpg", quality=96)
    job_path = write_job(
        tmp_path / "job.json",
        job_payload("image.compress", [source], {"quality": 55, "format": "jpeg"}),
    )
    out_dir = tmp_path / "collision-out"
    out_dir.mkdir()
    existing = out_dir / "عکس-پاییز-compressed.jpg"
    existing.write_bytes(b"pre-existing bytes")

    completed = run_cli(job_path, out_dir)
    assert completed.returncode == 0, completed.stderr
    result = json.loads(completed.stdout)
    assert result["ok"] is True
    output = result["outputs"][0]
    assert output["name"].startswith("عکس-پاییز-compressed-")
    assert output["name"] != existing.name
    assert (out_dir / output["name"]).is_file()
    assert existing.read_bytes() == b"pre-existing bytes"
    assert "عکس-پاییز" in completed.stdout
    assert "\\u0639" not in completed.stdout
    assert "outputs" in result and result["report"]["output_bytes"] == output["size_bytes"]


def test_cli_limits_and_timeout_return_limit_exceeded(tmp_path: Path) -> None:
    source = make_gradient_jpg(tmp_path / "input.jpg", size=(120, 80))
    limited_limits = dict(FULL_LIMITS)
    limited_limits["max_input_bytes"] = 10
    limited_job = write_job(
        tmp_path / "limited.json",
        job_payload("image.compress", [source], {"quality": 60}, limits=limited_limits),
    )
    limited = run_cli(limited_job, tmp_path / "limited-out")
    assert limited.returncode == 1
    limited_result = json.loads(limited.stdout)
    assert limited_result["error_code"] == "LIMIT_EXCEEDED"
    assert limited_result["details"]["max_input_bytes"] == 10

    timeout_limits = dict(FULL_LIMITS)
    timeout_limits["timeout_seconds"] = 1e-9
    timeout_job = write_job(
        tmp_path / "timeout.json",
        job_payload("image.compress", [source], {"quality": 60}, limits=timeout_limits),
    )
    timed_out = run_cli(timeout_job, tmp_path / "timeout-out")
    assert timed_out.returncode == 1
    timeout_result = json.loads(timed_out.stdout)
    assert timeout_result["error_code"] == "LIMIT_EXCEEDED"
    assert "Traceback" not in timed_out.stdout

    bad_limits = dict(FULL_LIMITS)
    bad_limits["max_pixels"] = 0
    bad_job = write_job(
        tmp_path / "bad-limits.json",
        job_payload("image.compress", [source], {"quality": 60}, limits=bad_limits),
    )
    bad = run_cli(bad_job, tmp_path / "bad-limits-out")
    assert bad.returncode == 1
    assert json.loads(bad.stdout)["error_code"] == "INVALID_INPUT"


def test_failed_job_rolls_back_already_published_outputs(tmp_path: Path) -> None:
    def failing_handler(ctx, params):
        ctx.write_text("partial.txt", "this file must be rolled back", "text/plain", "text")
        raise RuntimeError("simulated failure after publish")

    source = tmp_path / "input.txt"
    source.write_text("input", encoding="utf-8")
    TOOLS["test.rollback"] = ToolSpec("test.rollback", failing_handler, 1, 1)
    try:
        out_dir = tmp_path / "rollback-out"
        result = execute_job_payload(job_payload("test.rollback", [source]), out_dir)
    finally:
        TOOLS.pop("test.rollback", None)
    assert result["ok"] is False
    assert result["error_code"] == "PROCESSING_FAILED"
    assert "Traceback" not in json.dumps(result)
    assert list(out_dir.iterdir()) == []


def test_registry_matches_exact_tool_ids_and_examples_are_valid_json() -> None:
    assert set(TOOLS) == EXPECTED_TOOL_IDS
    assert len(TOOLS) == 113

    image_job = json.loads((EXAMPLES / "job-image-compress.json").read_text(encoding="utf-8"))
    assert image_job["tool_id"] == "image.compress"
    assert set(image_job) == {"job_id", "tool_id", "input_paths", "params", "limits"}
    assert set(image_job["limits"]) == {"max_input_bytes", "max_pixels", "max_pdf_pages", "timeout_seconds"}

    split_job = json.loads((EXAMPLES / "job-pdf-split.json").read_text(encoding="utf-8"))
    assert split_job["tool_id"] == "pdf.split"
    assert split_job["params"] == {"pages": "1-3,5", "mode": "separate"}

    success = json.loads((EXAMPLES / "result-success.json").read_text(encoding="utf-8"))
    assert success["ok"] is True
    assert success["report"]["saved_percent"] == round(
        (success["report"]["input_bytes"] - success["report"]["output_bytes"])
        / success["report"]["input_bytes"]
        * 100,
        2,
    )
    assert success["outputs"][0]["size_bytes"] == success["report"]["output_bytes"]

    error = json.loads((EXAMPLES / "result-error.json").read_text(encoding="utf-8"))
    assert error["ok"] is False
    assert error["error_code"] == "INVALID_INPUT"
    assert set(error) == {"ok", "job_id", "tool_id", "error_code", "message_fa", "details"}
