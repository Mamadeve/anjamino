from __future__ import annotations

import json
import uuid
from pathlib import Path

from PIL import Image, ImageDraw

from anjamino_worker.registry import execute_job_payload


def run_tool(
    tmp_path: Path,
    tool_id: str,
    inputs: list[Path] | None = None,
    params: dict | None = None,
    limits: dict | None = None,
) -> tuple[dict, Path]:
    out = tmp_path / f"out-{uuid.uuid4().hex[:10]}"
    payload = {
        "job_id": 21,
        "tool_id": tool_id,
        "input_paths": [str(path) for path in (inputs or [])],
        "params": params or {},
        "limits": limits or {},
    }
    return execute_job_payload(payload, out), out


def test_qr_generate_png_from_utf8_text_file_and_scan_roundtrip(tmp_path: Path) -> None:
    content = "Anjamino https://example.com/tool?id=123&mode=test"
    text_file = tmp_path / "qr-input.txt"
    text_file.write_text(content, encoding="utf-8")
    generated, out = run_tool(
        tmp_path,
        "qr.generate",
        [text_file],
        {
            "size": 512,
            "error_correction": "M",
            "foreground": "#111111",
            "background": "#ffffff",
            "format": "png",
        },
    )
    assert generated["ok"] is True, generated
    output = generated["outputs"][0]
    assert output["name"] == "anjamino-qr.png"
    assert output["mime_type"] == "image/png" and output["kind"] == "image"
    details = generated["report"]["details"]
    assert details["format"] == "png"
    assert details["size"] == 512
    assert details["error_correction"] == "M"
    assert details["text_length"] == len(content)
    assert details["foreground"] == "#111111"
    assert details["background"] == "#ffffff"
    assert details["module_pixels"] >= 1
    qr_path = out / output["path"]
    with Image.open(qr_path) as image:
        assert image.format == "PNG"
        assert image.size == (512, 512)

    scanned, scan_out = run_tool(tmp_path, "qr.scan", [qr_path])
    assert scanned["ok"] is True, scanned
    scanned_output = scanned["outputs"][0]
    assert scanned_output["mime_type"] == "text/plain"
    assert (scan_out / scanned_output["path"]).read_text(encoding="utf-8") == content
    assert scanned["report"]["details"]["qr_count"] == 1
    assert scanned["report"]["details"]["texts"] == [content]


def test_qr_generate_png_persian_unicode_roundtrip(tmp_path: Path) -> None:
    content = "سلام انجامینو ۱۲۳"
    generated, out = run_tool(
        tmp_path,
        "qr.generate",
        [],
        {"text": content, "size": 512, "error_correction": "Q", "format": "png"},
    )
    assert generated["ok"] is True, generated
    details = generated["report"]["details"]
    assert details["text_utf8_bytes"] == len(content.encode("utf-8"))
    assert details["error_correction"] == "Q"
    qr_path = out / generated["outputs"][0]["path"]
    scanned, scan_out = run_tool(tmp_path, "qr.scan", [qr_path])
    assert scanned["ok"] is True, scanned
    assert (scan_out / scanned["outputs"][0]["path"]).read_text(encoding="utf-8") == content


def test_qr_generate_override_svg_and_persian_text(tmp_path: Path) -> None:
    ignored = tmp_path / "ignored.txt"
    ignored.write_text("this file must be ignored because params.text is an override", encoding="utf-8")
    content = "سلام انجامینو"
    generated, out = run_tool(
        tmp_path,
        "qr.generate",
        [ignored],
        {
            "text": content,
            "size": 320,
            "error_correction": "H",
            "foreground": "#112233",
            "background": "#fefefe",
            "format": "svg",
        },
    )
    assert generated["ok"] is True, generated
    output = generated["outputs"][0]
    assert output["name"] == "anjamino-qr.svg"
    assert output["mime_type"] == "image/svg+xml" and output["kind"] == "image"
    svg = (out / output["path"]).read_text(encoding="utf-8")
    assert svg.startswith("<?xml")
    assert "<svg " in svg
    assert 'width="320" height="320"' in svg
    assert "viewBox=" in svg
    assert 'fill="#112233"' in svg
    assert 'fill="#fefefe"' in svg
    assert "<path d=" in svg
    details = generated["report"]["details"]
    assert details["format"] == "svg"
    assert details["size"] == 320
    assert details["error_correction"] == "H"
    assert details["text_length"] == len(content)


def test_qr_scan_multiple_codes_in_one_image(tmp_path: Path) -> None:
    first_text = "FIRST-QR-ANJAMINO"
    second_text = "SECOND-QR-ANJAMINO"
    first, first_out = run_tool(tmp_path, "qr.generate", [], {"text": first_text, "size": 384, "format": "png"})
    second, second_out = run_tool(tmp_path, "qr.generate", [], {"text": second_text, "size": 384, "format": "png"})
    assert first["ok"] and second["ok"]
    canvas = Image.new("RGB", (900, 480), (255, 255, 255))
    with Image.open(first_out / first["outputs"][0]["path"]) as left:
        canvas.paste(left, (30, 48))
    with Image.open(second_out / second["outputs"][0]["path"]) as right:
        canvas.paste(right, (486, 48))
    combined = tmp_path / "combined-qr.png"
    canvas.save(combined, format="PNG")

    scanned, scan_out = run_tool(tmp_path, "qr.scan", [combined])
    assert scanned["ok"] is True, scanned
    details = scanned["report"]["details"]
    assert details["qr_count"] == 2
    assert set(details["texts"]) == {first_text, second_text}
    output = scanned["outputs"][0]
    assert output["name"] == "qr-content.json"
    payload = json.loads((scan_out / output["path"]).read_text(encoding="utf-8"))
    assert payload["count"] == 2
    assert set(payload["texts"]) == {first_text, second_text}


def test_qr_generate_validates_parameters_and_inputs(tmp_path: Path) -> None:
    no_text, _ = run_tool(tmp_path, "qr.generate", [], {})
    assert no_text["ok"] is False and no_text["error_code"] == "INVALID_INPUT"

    empty_text, _ = run_tool(tmp_path, "qr.generate", [], {"text": ""})
    assert empty_text["ok"] is False and empty_text["error_code"] == "INVALID_INPUT"

    invalid_utf8 = tmp_path / "bad-utf8.txt"
    invalid_utf8.write_bytes(b"\xff\xfe\x80\x81not utf8")
    bad_file, _ = run_tool(tmp_path, "qr.generate", [invalid_utf8])
    assert bad_file["ok"] is False and bad_file["error_code"] == "INVALID_INPUT"

    empty_file = tmp_path / "empty.txt"
    empty_file.write_bytes(b"")
    empty_result, _ = run_tool(tmp_path, "qr.generate", [empty_file])
    assert empty_result["ok"] is False and empty_result["error_code"] == "INVALID_INPUT"

    invalid_cases = [
        {"text": "x", "size": 32},
        {"text": "x", "size": 5000},
        {"text": "x", "error_correction": "X"},
        {"text": "x", "format": "jpeg"},
        {"text": "x", "foreground": "#000000", "background": "#000000"},
        {"text": "x", "foreground": "not-a-color"},
        {"text": "A" * 5000},
        {"text": "x" * 300, "error_correction": "H", "size": 64},
    ]
    for params in invalid_cases:
        result, _ = run_tool(tmp_path, "qr.generate", [], params)
        assert result["ok"] is False and result["error_code"] == "INVALID_INPUT", (params.get("text", "")[:10], params)


def test_qr_scan_invalid_image_no_qr_and_limits(tmp_path: Path) -> None:
    plain = tmp_path / "plain.png"
    image = Image.new("RGB", (200, 200), (255, 255, 255))
    ImageDraw.Draw(image).rectangle((20, 20, 180, 180), fill=(10, 80, 160))
    image.save(plain, format="PNG")
    no_qr, no_qr_out = run_tool(tmp_path, "qr.scan", [plain])
    assert no_qr["ok"] is False and no_qr["error_code"] == "INVALID_INPUT"
    assert "QR" in no_qr["message_fa"]
    assert list(no_qr_out.iterdir()) == []

    not_image = tmp_path / "notes.txt"
    not_image.write_text("not an image", encoding="utf-8")
    bad, _ = run_tool(tmp_path, "qr.scan", [not_image])
    assert bad["ok"] is False and bad["error_code"] == "UNSUPPORTED_FORMAT"

    generated, out = run_tool(tmp_path, "qr.generate", [], {"text": "LIMIT-QR", "size": 256})
    assert generated["ok"]
    limited, limited_out = run_tool(
        tmp_path,
        "qr.scan",
        [out / generated["outputs"][0]["path"]],
        limits={"max_pixels": 100},
    )
    assert limited["ok"] is False and limited["error_code"] == "LIMIT_EXCEEDED"
    assert list(limited_out.iterdir()) == []

    missing, _ = run_tool(tmp_path, "qr.scan", [tmp_path / "missing.png"])
    assert missing["ok"] is False and missing["error_code"] == "INVALID_INPUT"

    extra, _ = run_tool(
        tmp_path,
        "qr.scan",
        [plain, plain],
    )
    assert extra["ok"] is False and extra["error_code"] == "INVALID_INPUT"
