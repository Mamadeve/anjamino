from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageOps

from anjamino_worker.registry import execute_job_payload


def run_tool(
    tmp_path: Path,
    tool_id: str,
    inputs: list[Path] | None = None,
    params: dict | None = None,
    limits: dict | None = None,
    out: Path | None = None,
) -> tuple[dict, Path]:
    if out is None:
        out = tmp_path / f"out-{uuid.uuid4().hex[:10]}"
    payload = {
        "job_id": 1,
        "tool_id": tool_id,
        "input_paths": [str(path) for path in (inputs or [])],
        "params": params or {},
        "limits": limits or {},
    }
    return execute_job_payload(payload, out), out


def make_gradient_image(size: tuple[int, int] = (640, 480)) -> Image.Image:
    width, height = size
    image = Image.new("RGB", size)
    pixels = image.load()
    for y in range(height):
        for x in range(width):
            pixels[x, y] = (
                int(40 + 180 * x / max(1, width - 1)),
                int(60 + 150 * y / max(1, height - 1)),
                int(100 + 100 * ((x + y) % 255) / 255),
            )
    if width >= 100 and height >= 80:
        draw = ImageDraw.Draw(image)
        draw.rectangle((width // 5, height // 5, width // 2, height // 2), fill=(220, 60, 40))
        draw.ellipse((width // 2, height // 3, width - 20, height - 20), fill=(30, 120, 210))
    return image


def make_input_png(path: Path, size: tuple[int, int] = (640, 480), **save_kwargs) -> Path:
    make_gradient_image(size).save(path, format="PNG", **save_kwargs)
    return path


def make_input_jpg(path: Path, size: tuple[int, int] = (640, 480), quality: int = 98) -> Path:
    make_gradient_image(size).save(path, format="JPEG", quality=quality)
    return path


def assert_measured_report(result: dict, out: Path, inputs: list[Path]) -> None:
    input_bytes = sum(path.stat().st_size for path in inputs)
    output_bytes = sum((out / output["path"]).stat().st_size for output in result["outputs"])
    assert result["report"]["input_bytes"] == input_bytes
    assert result["report"]["output_bytes"] == output_bytes
    expected_saved = round((input_bytes - output_bytes) / input_bytes * 100.0, 2) if input_bytes else 0.0
    assert result["report"]["saved_percent"] == expected_saved
    for output in result["outputs"]:
        assert output["size_bytes"] == (out / output["path"]).stat().st_size


# image.inspect


def test_image_inspect_reports_dimensions_exif_and_json(tmp_path: Path) -> None:
    path = tmp_path / "photo.jpg"
    image = make_gradient_image((320, 180))
    exif = Image.Exif()
    exif[271] = "Anjamino"
    exif[274] = 1
    image.save(path, format="JPEG", quality=90, exif=exif)
    result, out = run_tool(tmp_path, "image.inspect", [path])
    assert result["ok"] is True
    assert result["tool_id"] == "image.inspect"
    details = result["report"]["details"]
    assert details["width"] == 320
    assert details["height"] == 180
    assert details["format"] == "JPEG"
    assert details["mode"] == "RGB"
    assert details["size_bytes"] == path.stat().st_size
    assert details["has_exif"] is True
    assert details["frames"] == 1
    assert details["is_animated"] is False
    output_path = out / result["outputs"][0]["path"]
    assert output_path.suffix == ".json"
    assert json.loads(output_path.read_text(encoding="utf-8"))["width"] == 320
    assert_measured_report(result, out, [path])


def test_image_inspect_animated_gif_frames(tmp_path: Path) -> None:
    path = tmp_path / "animated.gif"
    frames = [
        Image.new("RGB", (60, 40), color)
        for color in ((255, 0, 0), (0, 200, 0), (0, 0, 255))
    ]
    frames[0].save(path, format="GIF", save_all=True, append_images=frames[1:], duration=80, loop=0, disposal=2)
    result, _out = run_tool(tmp_path, "image.inspect", [path])
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["format"] == "GIF"
    assert details["frames"] == 3
    assert details["is_animated"] is True


# image.compress


def test_image_compress_reduces_jpeg_and_reports_actual_sizes(tmp_path: Path) -> None:
    path = make_input_jpg(tmp_path / "input.jpg", quality=98)
    result, out = run_tool(tmp_path, "image.compress", [path], {"quality": 60, "format": "jpeg"})
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["format"] == "jpeg"
    assert details["quality"] == 60
    assert details["target_met"] is None
    output = result["outputs"][0]
    assert output["mime_type"] == "image/jpeg"
    assert output["kind"] == "image"
    assert output["size_bytes"] < path.stat().st_size
    assert result["report"]["saved_percent"] > 0
    assert Image.open(out / output["path"]).size == (640, 480)
    assert_measured_report(result, out, [path])


def test_image_compress_target_bytes_search_meets_and_reports_unmet_target(tmp_path: Path) -> None:
    path = make_input_jpg(tmp_path / "input.jpg", quality=98)
    target = int(path.stat().st_size * 0.5)
    result, out = run_tool(
        tmp_path,
        "image.compress",
        [path],
        {"quality": 95, "format": "jpeg", "target_bytes": target},
    )
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["target_met"] is True
    assert details["quality"] < 95
    assert result["outputs"][0]["size_bytes"] <= target
    assert len(details["attempted_qualities"]) >= 2

    tiny_result, tiny_out = run_tool(
        tmp_path,
        "image.compress",
        [path],
        {"quality": 95, "format": "jpeg", "target_bytes": 1},
    )
    assert tiny_result["ok"] is True
    assert tiny_result["report"]["details"]["target_met"] is False
    assert tiny_result["report"]["details"]["quality"] == 1
    assert tiny_result["outputs"][0]["size_bytes"] < path.stat().st_size
    assert_measured_report(tiny_result, tiny_out, [path])


def test_image_compress_resizes_with_max_dimensions(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "wide.png", (800, 400))
    result, out = run_tool(
        tmp_path,
        "image.compress",
        [path],
        {"quality": 80, "format": "webp", "max_width": 200, "max_height": 300},
    )
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["resized"] is True
    assert (details["output_width"], details["output_height"]) == (200, 100)
    with Image.open(out / result["outputs"][0]["path"]) as image:
        assert image.format == "WEBP"
        assert image.size == (200, 100)


def test_image_compress_no_improvement_returns_error_and_no_files(tmp_path: Path) -> None:
    path = tmp_path / "tiny.png"
    Image.new("RGB", (32, 32), (10, 20, 30)).save(path, format="PNG", optimize=True)
    result, out = run_tool(tmp_path, "image.compress", [path], {"format": "png", "quality": 100})
    assert result["ok"] is False
    assert result["error_code"] == "NO_IMPROVEMENT"
    assert "کوچک‌تر" in result["message_fa"]
    assert result["details"]["output_bytes"] >= result["details"]["input_bytes"]
    assert list(out.iterdir()) == []


def test_image_compress_keep_rejects_unsupported_bmp(tmp_path: Path) -> None:
    path = tmp_path / "image.bmp"
    Image.new("RGB", (40, 40), (1, 2, 3)).save(path, format="BMP")
    result, _out = run_tool(tmp_path, "image.compress", [path], {"format": "keep"})
    assert result["ok"] is False
    assert result["error_code"] == "UNSUPPORTED_FORMAT"


def test_image_compress_preserves_persian_filename(tmp_path: Path) -> None:
    path = make_input_jpg(tmp_path / "عکس-پاییز.jpg", (320, 240), quality=95)
    result, out = run_tool(tmp_path, "image.compress", [path], {"quality": 55, "format": "jpeg"})
    assert result["ok"] is True
    output = result["outputs"][0]
    assert output["name"].startswith("عکس-پاییز-compressed")
    assert (out / output["path"]).is_file()


def test_image_compress_output_names_are_collision_free(tmp_path: Path) -> None:
    path = make_input_jpg(tmp_path / "photo.jpg", quality=95)
    out = tmp_path / "shared-out"
    out.mkdir()
    existing = out / "photo-compressed.jpg"
    existing.write_bytes(b"existing file must stay")
    result, _out = run_tool(tmp_path, "image.compress", [path], {"quality": 55}, out=out)
    assert result["ok"] is True
    assert result["outputs"][0]["name"] != "photo-compressed.jpg"
    assert result["outputs"][0]["name"].startswith("photo-compressed-")
    assert existing.read_bytes() == b"existing file must stay"


# image.convert


def test_image_convert_flattens_transparency_on_white_for_jpeg(tmp_path: Path) -> None:
    path = tmp_path / "transparent.png"
    image = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rectangle((10, 10, 29, 29), fill=(255, 0, 0, 255))
    image.save(path, format="PNG")
    result, out = run_tool(tmp_path, "image.convert", [path], {"format": "jpeg", "quality": 95})
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["alpha_flattened_on_white"] is True
    with Image.open(out / result["outputs"][0]["path"]) as converted:
        assert converted.format == "JPEG"
        assert converted.mode == "RGB"
        corner = converted.getpixel((0, 0))
        center = converted.getpixel((20, 20))
        assert all(channel >= 245 for channel in corner)
        assert center[0] > 220 and center[1] < 40 and center[2] < 40
    assert_measured_report(result, out, [path])


def test_image_convert_formats_and_errors(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (80, 60))
    for target, expected_format in (("png", "PNG"), ("webp", "WEBP"), ("bmp", "BMP"), ("tiff", "TIFF"), ("gif", "GIF")):
        result, out = run_tool(tmp_path, "image.convert", [path], {"format": target})
        assert result["ok"] is True, result
        assert result["report"]["details"]["to_format"] == target
        with Image.open(out / result["outputs"][0]["path"]) as image:
            assert image.format == expected_format
    bad = run_tool(tmp_path, "image.convert", [path], {"format": "exe"})
    assert bad[0]["ok"] is False and bad[0]["error_code"] == "INVALID_INPUT"


# image.resize


def test_image_resize_width_height_percent_and_aspect_rules(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (200, 100))

    width_only, out = run_tool(tmp_path, "image.resize", [path], {"width": 100})
    assert width_only["ok"] is True
    assert (width_only["report"]["details"]["output_width"], width_only["report"]["details"]["output_height"]) == (100, 50)
    with Image.open(out / width_only["outputs"][0]["path"]) as image:
        assert image.size == (100, 50)

    upscale_denied, _ = run_tool(tmp_path, "image.resize", [path], {"percent": 150})
    assert upscale_denied["ok"] is False and upscale_denied["error_code"] == "NO_IMPROVEMENT"

    upscale_allowed, out = run_tool(tmp_path, "image.resize", [path], {"width": 400, "allow_upscale": True})
    assert upscale_allowed["ok"] is True
    assert upscale_allowed["report"]["details"]["output_width"] == 400
    assert upscale_allowed["report"]["details"]["output_height"] == 200

    distorted, out = run_tool(
        tmp_path,
        "image.resize",
        [path],
        {"width": 100, "height": 100, "keep_aspect": False},
    )
    assert distorted["ok"] is True
    with Image.open(out / distorted["outputs"][0]["path"]) as image:
        assert image.size == (100, 100)

    percent, out = run_tool(tmp_path, "image.resize", [path], {"percent": 50, "allow_upscale": True})
    assert percent["ok"] is True
    with Image.open(out / percent["outputs"][0]["path"]) as image:
        assert image.size == (100, 50)


def test_image_resize_invalid_parameter_combinations(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (80, 60))
    assert run_tool(tmp_path, "image.resize", [path], {})[0]["error_code"] == "INVALID_INPUT"
    assert run_tool(tmp_path, "image.resize", [path], {"percent": 50, "width": 40})[0]["error_code"] == "INVALID_INPUT"
    assert (
        run_tool(tmp_path, "image.resize", [path], {"width": 40, "keep_aspect": False})[0]["error_code"]
        == "INVALID_INPUT"
    )
    assert run_tool(tmp_path, "image.resize", [path], {"width": 0})[0]["error_code"] == "INVALID_INPUT"


# image.transform


def test_image_transform_matches_documented_order(tmp_path: Path) -> None:
    path = tmp_path / "shape.png"
    image = Image.new("RGB", (60, 40), (250, 240, 230))
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, 24, 15), fill=(255, 0, 0))
    draw.rectangle((35, 20, 59, 39), fill=(0, 0, 255))
    image.save(path, format="PNG")

    result, out = run_tool(
        tmp_path,
        "image.transform",
        [path],
        {"rotate_degrees": 90, "flip_horizontal": True, "grayscale": True, "invert": True},
    )
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["order"] == [
        "exif_transpose",
        "rotate_ccw",
        "flip_horizontal",
        "flip_vertical",
        "grayscale",
        "invert",
    ]
    assert details["applied"] == ["exif_transpose", "rotate", "flip_horizontal", "grayscale", "invert"]
    assert (details["output_width"], details["output_height"]) == (40, 60)

    expected = image.rotate(90, resample=Image.Resampling.BICUBIC, expand=True, fillcolor=0)
    expected = ImageOps.mirror(expected).convert("L")
    expected = ImageOps.invert(expected)
    with Image.open(out / result["outputs"][0]["path"]) as actual:
        assert actual.format == "PNG"
        assert ImageChops.difference(actual.convert("L"), expected).getbbox() is None


def test_image_transform_no_operations_is_no_improvement(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (40, 30))
    result, _out = run_tool(tmp_path, "image.transform", [path], {})
    assert result["ok"] is False
    assert result["error_code"] == "NO_IMPROVEMENT"


# image.strip_metadata


def test_image_strip_metadata_removes_exif_comment_and_keeps_icc(tmp_path: Path) -> None:
    path = tmp_path / "tagged.jpg"
    exif = Image.Exif()
    exif[271] = "Anjamino Camera"
    exif[274] = 1
    icc = b"ANJAMINO_TEST_ICC_PROFILE_BYTES"
    make_gradient_image((160, 120)).save(
        path,
        format="JPEG",
        quality=92,
        exif=exif,
        comment=b"secret comment",
        icc_profile=icc,
    )
    with Image.open(path) as original:
        assert "exif" in original.info
        assert "comment" in original.info
        assert original.info.get("icc_profile") == icc

    result, out = run_tool(tmp_path, "image.strip_metadata", [path])
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["metadata_removed"] is True
    assert "exif" in details["removed_fields"]
    assert "comment" in details["removed_fields"]
    assert details["icc_preserved"] is True
    with Image.open(out / result["outputs"][0]["path"]) as cleaned:
        assert "exif" not in cleaned.info
        assert "comment" not in cleaned.info
        assert not cleaned.getexif()
        assert cleaned.info.get("icc_profile") == icc
        assert cleaned.size == (160, 120)


def test_image_strip_metadata_copies_clean_file_exactly(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "clean.png", (70, 50))
    result, out = run_tool(tmp_path, "image.strip_metadata", [path])
    assert result["ok"] is True
    assert result["report"]["details"]["metadata_removed"] is False
    assert result["report"]["details"]["removed_fields"] == []
    output_path = out / result["outputs"][0]["path"]
    assert output_path.read_bytes() == path.read_bytes()
    assert hashlib.sha256(output_path.read_bytes()).hexdigest() == hashlib.sha256(path.read_bytes()).hexdigest()


# image.watermark_text


def test_image_watermark_text_changes_pixels_and_keeps_dimensions(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (320, 200), compress_level=1)
    result, out = run_tool(
        tmp_path,
        "image.watermark_text",
        [path],
        {
            "text": "Anjamino",
            "position": "center",
            "opacity": 150,
            "font_size_percent": 14,
            "color": "#ff2020",
        },
    )
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["position"] == "center"
    assert details["opacity"] == 150
    assert details["color"] == "#ff2020"
    assert details["font_size_percent"] == 14.0
    with Image.open(path) as before, Image.open(out / result["outputs"][0]["path"]) as after:
        assert after.size == before.size == (320, 200)
        assert ImageChops.difference(before.convert("RGB"), after.convert("RGB")).getbbox() is not None


def test_image_watermark_text_supports_persian_unicode_text(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (520, 300), compress_level=1)
    text = "سلام انجامینو"
    result, out = run_tool(
        tmp_path,
        "image.watermark_text",
        [path],
        {
            "text": text,
            "position": "bottom-center",
            "opacity": 200,
            "font_size_percent": 12,
            "color": "#ffffff",
        },
    )
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["text_length"] == len(text)
    assert details["position"] == "bottom-center"
    assert isinstance(details["font_limited"], bool)
    assert isinstance(details["raqm"], bool)
    assert isinstance(details["shaping_fallback"], bool)
    assert (out / result["outputs"][0]["path"]).is_file()
    with Image.open(out / result["outputs"][0]["path"]) as after:
        assert after.size == (520, 300)


def test_image_watermark_invalid_parameters(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (80, 60))
    assert run_tool(tmp_path, "image.watermark_text", [path], {})[0]["error_code"] == "INVALID_INPUT"
    assert (
        run_tool(tmp_path, "image.watermark_text", [path], {"text": "x", "position": "nowhere"})[0]["error_code"]
        == "INVALID_INPUT"
    )
    assert (
        run_tool(tmp_path, "image.watermark_text", [path], {"text": "x", "opacity": 0})[0]["error_code"]
        == "INVALID_INPUT"
    )
    assert (
        run_tool(tmp_path, "image.watermark_text", [path], {"text": "x", "color": "not-a-color"})[0]["error_code"]
        == "INVALID_INPUT"
    )


# Validation, limits, and registry level errors


def test_image_invalid_input_pixel_limit_and_parameter_errors(tmp_path: Path) -> None:
    missing, _ = run_tool(tmp_path, "image.inspect", [tmp_path / "missing.png"])
    assert missing["ok"] is False and missing["error_code"] == "INVALID_INPUT"

    fake = tmp_path / "fake.png"
    fake.write_text("this is not an image", encoding="utf-8")
    invalid, _ = run_tool(tmp_path, "image.inspect", [fake])
    assert invalid["ok"] is False and invalid["error_code"] == "UNSUPPORTED_FORMAT"

    large = make_input_png(tmp_path / "large.png", (50, 50))
    limited, _ = run_tool(tmp_path, "image.inspect", [large], limits={"max_pixels": 100})
    assert limited["ok"] is False and limited["error_code"] == "LIMIT_EXCEEDED"

    oversized, _ = run_tool(tmp_path, "image.inspect", [large], limits={"max_input_bytes": 10})
    assert oversized["ok"] is False and oversized["error_code"] == "LIMIT_EXCEEDED"

    for bad_params in ({"quality": 0}, {"quality": 101}, {"quality": True}, {"format": "exe"}):
        result, _ = run_tool(tmp_path, "image.compress", [large], bad_params)
        assert result["ok"] is False and result["error_code"] == "INVALID_INPUT"

    expired, _ = run_tool(tmp_path, "image.inspect", [large], limits={"timeout_seconds": 1e-9})
    assert expired["ok"] is False and expired["error_code"] == "LIMIT_EXCEEDED"


def test_image_tool_rejects_wrong_input_count_and_unknown_tool(tmp_path: Path) -> None:
    path = make_input_png(tmp_path / "input.png", (20, 20))
    extra, _ = run_tool(tmp_path, "image.inspect", [path, path])
    assert extra["ok"] is False and extra["error_code"] == "INVALID_INPUT"
    unknown, _ = run_tool(tmp_path, "image.not_real", [path])
    assert unknown["ok"] is False and unknown["error_code"] == "UNSUPPORTED_FORMAT"
