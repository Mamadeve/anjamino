from __future__ import annotations

import io
import json
import uuid
import zipfile
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops, ImageDraw
from pypdf import PdfReader

from anjamino_worker.errors import WorkerError
from anjamino_worker.registry import execute_job_payload
from anjamino_worker.tools.pdf import parse_page_ranges


def run_tool(
    tmp_path: Path,
    tool_id: str,
    inputs: list[Path] | None = None,
    params: dict | None = None,
    limits: dict | None = None,
) -> tuple[dict, Path]:
    out = tmp_path / f"out-{uuid.uuid4().hex[:10]}"
    payload = {
        "job_id": 7,
        "tool_id": tool_id,
        "input_paths": [str(path) for path in (inputs or [])],
        "params": params or {},
        "limits": limits or {},
    }
    return execute_job_payload(payload, out), out


def pattern_image(size: tuple[int, int] = (600, 600)) -> Image.Image:
    width, height = size
    image = Image.new("RGB", size)
    pixels = image.load()
    for y in range(height):
        for x in range(width):
            pixels[x, y] = (
                (x * 2 + y) % 256,
                (x + y * 3) % 256,
                (x * y // 7) % 256,
            )
    draw = ImageDraw.Draw(image)
    draw.rectangle((40, 40, width // 2, height // 2), fill=(240, 80, 40))
    draw.ellipse((width // 2, height // 3, width - 30, height - 30), fill=(20, 110, 220))
    return image


def make_pdf(
    path: Path,
    page_count: int = 3,
    text_prefix: str = "Hello page",
    with_image: bool = False,
    metadata: dict[str, str] | None = None,
    xmp: bool = False,
    empty_pages: tuple[int, ...] = (),
) -> Path:
    doc = pymupdf.open()
    image_bytes = b""
    if with_image:
        buffer = io.BytesIO()
        pattern_image((600, 600)).save(buffer, format="PNG", compress_level=1)
        image_bytes = buffer.getvalue()
    for page_number in range(1, page_count + 1):
        page = doc.new_page(width=595, height=842)
        if page_number not in empty_pages:
            page.insert_text((72, 80), f"{text_prefix} {page_number}", fontsize=14)
        if with_image and page_number == 1:
            page.insert_image(pymupdf.Rect(72, 120, 372, 420), stream=image_bytes)
    if metadata:
        doc.set_metadata(metadata)
    if xmp:
        doc.set_xml_metadata(
            '<x:xmpmeta xmlns:x="adobe:ns:meta/">'
            '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
            '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">'
            "<dc:title><rdf:Alt><rdf:li xml:lang=\"x-default\">Secret XMP Title</rdf:li></rdf:Alt></dc:title>"
            "</rdf:Description></rdf:RDF></x:xmpmeta>"
        )
    doc.save(str(path), garbage=1, deflate=True)
    doc.close()
    return path


def page_texts(path: Path) -> list[str]:
    with pymupdf.open(str(path)) as doc:
        return [page.get_text("text") for page in doc]


def render_page(path: Path, page_index: int = 0) -> Image.Image:
    with pymupdf.open(str(path)) as doc:
        pixmap = doc[page_index].get_pixmap(dpi=72, alpha=False)
        return Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)


# page range parser


def test_parse_page_ranges_valid_persian_digits_and_whitespace() -> None:
    assert parse_page_ranges("1-3,5,8-10", 10) == [1, 2, 3, 5, 8, 9, 10]
    assert parse_page_ranges(" 2 , 4-5 ", 5) == [2, 4, 5]
    assert parse_page_ranges("۱-۲،۴", 5) == [1, 2, 4]
    assert parse_page_ranges("٣", 3) == [3]


def test_parse_page_ranges_rejects_invalid_specs() -> None:
    invalid_specs = ["", "   ", "0", "1-0", "3-1", "1--2", "1,,2", "1-2,2", "a", "1-4", "1-", "-2", "1.5", "1;2"]
    for spec in invalid_specs:
        try:
            parse_page_ranges(spec, 3)
        except WorkerError as error:
            assert error.code == "INVALID_INPUT", (spec, error.code)
        else:
            raise AssertionError(f"spec should be rejected: {spec!r}")


# pdf.inspect


def test_pdf_inspect_reports_pages_sizes_metadata_and_text(tmp_path: Path) -> None:
    path = make_pdf(
        tmp_path / "report.pdf",
        page_count=3,
        metadata={"title": "Quarterly Report", "author": "Anjamino", "subject": "Tests"},
    )
    result, out = run_tool(tmp_path, "pdf.inspect", [path])
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["page_count"] == 3
    assert details["encrypted"] is False
    assert details["needs_password"] is False
    assert details["metadata"]["title"] == "Quarterly Report"
    assert details["metadata"]["author"] == "Anjamino"
    assert details["has_text"] is True
    assert details["pages_with_text"] == 3
    assert len(details["pages"]) == 3
    assert details["pages"][0]["width_pt"] == 595.0
    assert details["pages"][0]["height_pt"] == 842.0
    assert details["page_sizes"] == [{"width_pt": 595.0, "height_pt": 842.0}]
    saved = json.loads((out / result["outputs"][0]["path"]).read_text(encoding="utf-8"))
    assert saved["page_count"] == 3
    assert (out / result["outputs"][0]["path"]).suffix == ".json"


def test_pdf_inspect_detects_empty_pages(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "mixed.pdf", page_count=3, empty_pages=(2,))
    result, _out = run_tool(tmp_path, "pdf.inspect", [path])
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["pages_with_text"] == 2
    assert details["pages"][1]["has_text"] is False
    assert details["has_text"] is True


# pdf.compress


def test_pdf_compress_replaces_large_image_and_keeps_text(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "heavy.pdf", page_count=2, with_image=True)
    result, out = run_tool(
        tmp_path,
        "pdf.compress",
        [path],
        {"image_dpi": 72, "jpeg_quality": 50, "grayscale": False},
    )
    assert result["ok"] is True, result
    details = result["report"]["details"]
    assert details["images_found"] >= 1
    assert details["images_replaced"] >= 1
    assert details["image_dpi"] == 72.0
    assert details["jpeg_quality"] == 50
    output = result["outputs"][0]
    output_path = out / output["path"]
    assert output_path.stat().st_size < path.stat().st_size
    assert result["report"]["saved_percent"] > 0
    assert "Hello page 1" in page_texts(output_path)[0]
    assert "Hello page 2" in page_texts(output_path)[1]
    with pymupdf.open(str(output_path)) as doc:
        images = doc[0].get_images(full=True)
        assert images and images[0][2] == 300 and images[0][3] == 300


def test_pdf_compress_grayscale_and_no_improvement(tmp_path: Path) -> None:
    gray_source = make_pdf(tmp_path / "gray.pdf", page_count=1, with_image=True)
    gray_result, _gray_out = run_tool(
        tmp_path,
        "pdf.compress",
        [gray_source],
        {"image_dpi": 60, "jpeg_quality": 55, "grayscale": True},
    )
    assert gray_result["ok"] is True
    assert gray_result["report"]["details"]["grayscale"] is True

    current = make_pdf(tmp_path / "text-only.pdf", page_count=2)
    for _attempt in range(4):
        result, out = run_tool(tmp_path, "pdf.compress", [current], {"image_dpi": 100, "jpeg_quality": 60})
        if result["ok"]:
            current = out / result["outputs"][0]["path"]
            continue
        assert result["error_code"] == "NO_IMPROVEMENT"
        assert "کوچک‌تر" in result["message_fa"]
        assert list(out.iterdir()) == []
        break
    else:
        raise AssertionError("pdf.compress never returned NO_IMPROVEMENT for an already compact PDF")

    invalid_bool, _ = run_tool(tmp_path, "pdf.compress", [gray_source], {"grayscale": "yes"})
    assert invalid_bool["ok"] is False and invalid_bool["error_code"] == "INVALID_INPUT"


# pdf.merge and pdf.split


def test_pdf_merge_preserves_order_and_checks_total_pages(tmp_path: Path) -> None:
    first = make_pdf(tmp_path / "first.pdf", 2, text_prefix="Alpha")
    second = make_pdf(tmp_path / "second.pdf", 2, text_prefix="Beta")
    result, out = run_tool(tmp_path, "pdf.merge", [first, second], {})
    assert result["ok"] is True
    output_path = out / result["outputs"][0]["path"]
    texts = page_texts(output_path)
    assert len(texts) == 4
    assert "Alpha 1" in texts[0] and "Alpha 2" in texts[1]
    assert "Beta 1" in texts[2] and "Beta 2" in texts[3]
    assert [item["file_name"] for item in result["report"]["details"]["inputs"]] == ["first.pdf", "second.pdf"]
    assert result["report"]["details"]["total_pages"] == 4

    limited, _ = run_tool(tmp_path, "pdf.merge", [first, second], limits={"max_pdf_pages": 3})
    assert limited["ok"] is False and limited["error_code"] == "LIMIT_EXCEEDED"

    too_few, _ = run_tool(tmp_path, "pdf.merge", [first], {})
    assert too_few["ok"] is False and too_few["error_code"] == "INVALID_INPUT"


def test_pdf_split_separate_and_single_modes(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "source.pdf", 4, text_prefix="Section")
    separate, out = run_tool(
        tmp_path,
        "pdf.split",
        [path],
        {"pages": "1-2,4", "mode": "separate"},
    )
    assert separate["ok"] is True
    assert [output["name"] for output in separate["outputs"]] == [
        "source-page-0001.pdf",
        "source-page-0002.pdf",
        "source-page-0004.pdf",
    ]
    for output, expected_text in zip(separate["outputs"], ("Section 1", "Section 2", "Section 4")):
        texts = page_texts(out / output["path"])
        assert len(texts) == 1 and expected_text in texts[0]
    assert separate["report"]["details"]["selected_pages"] == [1, 2, 4]

    single, single_out = run_tool(
        tmp_path,
        "pdf.split",
        [path],
        {"pages": "2-3", "mode": "single"},
    )
    assert single["ok"] is True
    single_texts = page_texts(single_out / single["outputs"][0]["path"])
    assert len(single_texts) == 2
    assert "Section 2" in single_texts[0] and "Section 3" in single_texts[1]

    all_pages, all_out = run_tool(tmp_path, "pdf.split", [path], {"mode": "separate"})
    assert all_pages["ok"] is True
    assert len(all_pages["outputs"]) == 4
    assert page_texts(all_out / all_pages["outputs"][3]["path"]) == ["Section 4\n"]


def test_pdf_split_validates_page_ranges_mode_and_persian_filename(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "سند-آزمایش.pdf", 2, text_prefix="PersianDoc")
    good, out = run_tool(tmp_path, "pdf.split", [path], {"pages": "1", "mode": "single"})
    assert good["ok"] is True
    assert good["outputs"][0]["name"].startswith("سند-آزمایش-pages")
    assert (out / good["outputs"][0]["path"]).is_file()

    for params in (
        {"pages": "3"},
        {"pages": "2-1"},
        {"pages": "1-3"},
        {"pages": "0"},
        {"pages": "1,1"},
        {"pages": "1-2", "mode": "invalid"},
    ):
        result, _ = run_tool(tmp_path, "pdf.split", [path], params)
        assert result["ok"] is False and result["error_code"] == "INVALID_INPUT", params


# pdf.extract_text


def test_pdf_extract_text_writes_utf8_with_page_separators(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "book.pdf", 3, text_prefix="Café", empty_pages=(2,))
    result, out = run_tool(tmp_path, "pdf.extract_text", [path], {})
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["selected_pages"] == [1, 2, 3]
    assert details["pages_with_text"] == 2
    assert details["empty_pages"] == 1
    output = result["outputs"][0]
    assert output["name"] == "book-text.txt"
    assert output["mime_type"] == "text/plain"
    text = (out / output["path"]).read_text(encoding="utf-8")
    assert "--- Page 1 ---" in text
    assert "Café 1" in text
    assert "--- Page 2 ---" in text
    assert "Café 2" not in text
    assert "Café 3" in text
    assert "Café".encode("utf-8") in (out / output["path"]).read_bytes()

    filtered, _ = run_tool(tmp_path, "pdf.extract_text", [path], {"pages": "3"})
    assert filtered["ok"] is True
    assert filtered["report"]["details"]["selected_pages"] == [3]


# pdf.to_images


def test_pdf_to_images_single_and_multi_page_zip(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "pages.pdf", 2, text_prefix="Render")
    single, single_out = run_tool(tmp_path, "pdf.to_images", [path], {"pages": "1", "dpi": 72, "format": "png"})
    assert single["ok"] is True
    output = single["outputs"][0]
    assert output["mime_type"] == "image/png" and output["kind"] == "image"
    assert output["name"] == "pages-page-0001.png"
    with Image.open(single_out / output["path"]) as image:
        assert image.format == "PNG"
        assert image.size == (595, 842)
    assert single["report"]["details"]["zipped"] is False

    jpeg, jpeg_out = run_tool(tmp_path, "pdf.to_images", [path], {"pages": "2", "dpi": 60, "format": "jpeg"})
    assert jpeg["ok"] is True
    assert jpeg["outputs"][0]["mime_type"] == "image/jpeg"
    with Image.open(jpeg_out / jpeg["outputs"][0]["path"]) as image:
        assert image.format == "JPEG"

    multi, multi_out = run_tool(tmp_path, "pdf.to_images", [path], {"dpi": 72, "format": "png"})
    assert multi["ok"] is True
    output = multi["outputs"][0]
    assert output["mime_type"] == "application/zip" and output["kind"] == "archive"
    assert output["name"] == "pages-images.zip"
    assert multi["report"]["details"]["zipped"] is True
    with zipfile.ZipFile(multi_out / output["path"], "r") as archive:
        names = archive.namelist()
        assert names == ["page-0001.png", "page-0002.png"]
        data = archive.read(names[0])
        with Image.open(io.BytesIO(data)) as first_page:
            assert first_page.format == "PNG" and first_page.size == (595, 842)

    limited, _ = run_tool(tmp_path, "pdf.to_images", [path], {"dpi": 300, "pages": "1"}, limits={"max_pixels": 1000})
    assert limited["ok"] is False and limited["error_code"] == "LIMIT_EXCEEDED"


# pdf.rotate


def test_pdf_rotate_selected_pages_and_validation(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "rotate.pdf", 2)
    result, out = run_tool(tmp_path, "pdf.rotate", [path], {"degrees": 90, "pages": "2"})
    assert result["ok"] is True
    output_path = out / result["outputs"][0]["path"]
    with pymupdf.open(str(output_path)) as doc:
        assert doc[0].rotation == 0
        assert doc[1].rotation == 90
        assert abs(doc[1].rect.width - 842.0) < 0.1
    assert result["report"]["details"]["rotations_after"]["2"] == 90

    with pymupdf.open(str(path)) as doc:
        assert doc[1].rotation == 0

    for bad_degrees in (0, 45, 360, -90, "90", True):
        bad, _ = run_tool(tmp_path, "pdf.rotate", [path], {"degrees": bad_degrees})
        assert bad["ok"] is False and bad["error_code"] == "INVALID_INPUT", bad_degrees


# pdf.watermark_text


def test_pdf_watermark_text_changes_rendering_and_keeps_content(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "wm.pdf", 2, text_prefix="Body")
    before = render_page(path, 0)
    result, out = run_tool(
        tmp_path,
        "pdf.watermark_text",
        [path],
        {"text": "CONFIDENTIAL", "opacity": 0.3, "font_size": 44, "rotation": 45},
    )
    assert result["ok"] is True
    output_path = out / result["outputs"][0]["path"]
    after = render_page(output_path, 0)
    assert before.size == after.size
    assert ImageChops.difference(before, after).getbbox() is not None
    assert "Body 1" in page_texts(output_path)[0]
    details = result["report"]["details"]
    assert details["text_length"] == len("CONFIDENTIAL")
    assert details["pages"] == 2
    assert details["opacity"] == 0.3
    assert details["rotation"] == 45.0
    assert render_page(output_path, 1).size == render_page(path, 1).size

    persian, persian_out = run_tool(
        tmp_path,
        "pdf.watermark_text",
        [path],
        {"text": "محرمانه انجامینو", "opacity": 0.4, "font_size": 36, "rotation": 30},
    )
    assert persian["ok"] is True
    assert persian["report"]["details"]["text_length"] == len("محرمانه انجامینو")
    assert (persian_out / persian["outputs"][0]["path"]).is_file()

    invalid, _ = run_tool(tmp_path, "pdf.watermark_text", [path], {"text": "x", "opacity": 2})
    assert invalid["ok"] is False and invalid["error_code"] == "INVALID_INPUT"


# pdf.encrypt and pdf.decrypt


def test_pdf_encrypt_decrypt_and_password_error_codes(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "secret.pdf", 2, text_prefix="Private")
    encrypted, enc_out = run_tool(
        tmp_path,
        "pdf.encrypt",
        [path],
        {"user_password": "user-pass-123", "owner_password": "owner-pass-456"},
    )
    assert encrypted["ok"] is True, encrypted
    enc_path = enc_out / encrypted["outputs"][0]["path"]
    assert encrypted["report"]["details"]["algorithm"] == "AES-256"
    assert "user-pass-123" not in json.dumps(encrypted)
    assert "owner-pass-456" not in json.dumps(encrypted)
    reader = PdfReader(str(enc_path))
    assert reader.is_encrypted is True

    inspected, _ = run_tool(tmp_path, "pdf.inspect", [enc_path])
    assert inspected["ok"] is True
    assert inspected["report"]["details"]["encrypted"] is True
    assert inspected["report"]["details"]["needs_password"] is True
    assert inspected["report"]["details"]["has_text"] is None

    locked, _ = run_tool(tmp_path, "pdf.extract_text", [enc_path])
    assert locked["ok"] is False and locked["error_code"] == "PASSWORD_REQUIRED"

    missing, _ = run_tool(tmp_path, "pdf.decrypt", [enc_path], {})
    assert missing["ok"] is False and missing["error_code"] == "PASSWORD_REQUIRED"
    wrong, _ = run_tool(tmp_path, "pdf.decrypt", [enc_path], {"password": "not-the-password"})
    assert wrong["ok"] is False and wrong["error_code"] == "WRONG_PASSWORD"
    assert "درست نیست" in wrong["message_fa"]

    decrypted, dec_out = run_tool(tmp_path, "pdf.decrypt", [enc_path], {"password": "user-pass-123"})
    assert decrypted["ok"] is True, decrypted
    dec_path = dec_out / decrypted["outputs"][0]["path"]
    assert PdfReader(str(dec_path)).is_encrypted is False
    texts = page_texts(dec_path)
    assert len(texts) == 2 and "Private 1" in texts[0]

    no_need, _ = run_tool(tmp_path, "pdf.decrypt", [path], {"password": "anything"})
    assert no_need["ok"] is False and no_need["error_code"] == "NO_IMPROVEMENT"

    no_password, _ = run_tool(tmp_path, "pdf.encrypt", [path], {"owner_password": "owner"})
    assert no_password["ok"] is False and no_password["error_code"] == "INVALID_INPUT"

    already_encrypted, _ = run_tool(
        tmp_path,
        "pdf.encrypt",
        [enc_path],
        {"user_password": "again"},
    )
    assert already_encrypted["ok"] is False and already_encrypted["error_code"] == "PASSWORD_REQUIRED"


# pdf.remove_metadata


def test_pdf_remove_metadata_clears_info_and_xmp(tmp_path: Path) -> None:
    path = make_pdf(
        tmp_path / "tagged.pdf",
        page_count=2,
        metadata={"title": "Top Secret Title", "author": "Anjamino", "subject": "Sensitive Metadata"},
        xmp=True,
    )
    with pymupdf.open(str(path)) as doc:
        assert doc.metadata.get("title") == "Top Secret Title"
        assert doc.get_xml_metadata().strip()
    result, out = run_tool(tmp_path, "pdf.remove_metadata", [path], {})
    assert result["ok"] is True
    details = result["report"]["details"]
    assert "title" in details["removed_fields"]
    assert "author" in details["removed_fields"]
    assert details["had_xmp_metadata"] is True
    output_path = out / result["outputs"][0]["path"]
    with pymupdf.open(str(output_path)) as doc:
        assert doc.page_count == 2
        metadata = {key: value for key, value in doc.metadata.items() if value}
        assert metadata.get("title", "") == ""
        assert metadata.get("author", "") == ""
        assert metadata.get("subject", "") == ""
        assert not (doc.get_xml_metadata() or "").strip()
    assert "Hello page 1" in page_texts(output_path)[0]


# invalid PDFs and limits


def test_pdf_invalid_inputs_and_page_limit(tmp_path: Path) -> None:
    not_pdf = tmp_path / "not.pdf"
    not_pdf.write_text("plain text with a pdf extension", encoding="utf-8")
    unsupported, _ = run_tool(tmp_path, "pdf.inspect", [not_pdf])
    assert unsupported["ok"] is False and unsupported["error_code"] == "UNSUPPORTED_FORMAT"

    broken = tmp_path / "broken.pdf"
    broken.write_bytes(b"%PDF-1.7\nthis is not a real pdf body")
    invalid, _ = run_tool(tmp_path, "pdf.inspect", [broken])
    assert invalid["ok"] is False and invalid["error_code"] == "INVALID_INPUT"

    empty = tmp_path / "empty.pdf"
    empty.write_bytes(b"")
    empty_result, _ = run_tool(tmp_path, "pdf.inspect", [empty])
    assert empty_result["ok"] is False and empty_result["error_code"] == "INVALID_INPUT"

    path = make_pdf(tmp_path / "three.pdf", 3)
    limited, _ = run_tool(tmp_path, "pdf.inspect", [path], limits={"max_pdf_pages": 2})
    assert limited["ok"] is False and limited["error_code"] == "LIMIT_EXCEEDED"
    limited_split, _ = run_tool(tmp_path, "pdf.split", [path], {"mode": "single"}, limits={"max_pdf_pages": 2})
    assert limited_split["ok"] is False and limited_split["error_code"] == "LIMIT_EXCEEDED"
    missing, _ = run_tool(tmp_path, "pdf.inspect", [tmp_path / "missing.pdf"])
    assert missing["ok"] is False and missing["error_code"] == "INVALID_INPUT"
