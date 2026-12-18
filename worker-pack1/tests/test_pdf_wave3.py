from __future__ import annotations

import uuid
from pathlib import Path

import pymupdf
import pytest
from PIL import Image
from pypdf import PdfReader

from anjamino_worker.registry import execute_job_payload
from anjamino_worker.tools.pdf_wave3 import gregorian_to_jalali


def run_tool(tmp_path, tool_id, inputs=None, params=None):
    out = tmp_path / f"out-{uuid.uuid4().hex[:10]}"
    payload = {"job_id": 3, "tool_id": tool_id,
               "input_paths": [str(p) for p in (inputs or [])], "params": params or {}, "limits": {}}
    return execute_job_payload(payload, out), out


def make_pdf(path: Path, pages: int = 4, prefix: str = "Page") -> Path:
    doc = pymupdf.open()
    for i in range(1, pages + 1):
        page = doc.new_page(width=595, height=842)
        page.insert_text((72, 80), f"{prefix} {i} secretword", fontsize=14)
    doc.set_metadata({"title": "Wave3"})
    doc.embfile_add("note.txt", b"attachment-data")
    doc.save(str(path)); doc.close()
    return path


def out_pdf(result, out: Path) -> pymupdf.Document:
    assert result["ok"], result
    return pymupdf.open(str(out / result["outputs"][0]["path"]))


def test_jalali_vectors():
    assert gregorian_to_jalali(2024, 3, 20) == (1403, 1, 1)
    assert gregorian_to_jalali(2025, 3, 20) == (1403, 12, 30)
    assert gregorian_to_jalali(2026, 12, 19) == (1405, 9, 28)


@pytest.mark.parametrize("mode,params,expected", [
    ("delete", {"pages": "2"}, 3), ("duplicate", {"pages": "1"}, 5),
    ("reverse", {}, 4), ("odd", {}, 2), ("even", {}, 2),
    ("extract", {"pages": "۲-۳"}, 2), ("reorder", {"pages": "3,1,1"}, 3),
])
def test_organize(tmp_path, mode, params, expected):
    src = make_pdf(tmp_path / "a.pdf")
    result, out = run_tool(tmp_path, "pdf.organize", [src], {"mode": mode, **params})
    with out_pdf(result, out) as doc:
        assert doc.page_count == expected


def test_stamps(tmp_path):
    src = make_pdf(tmp_path / "a.pdf")
    for tool, params in [("pdf.page_numbers", {}), ("pdf.header_footer", {"header": "سربرگ", "footer": "صفحه {page}"}),
                         ("pdf.add_date", {}), ("pdf.bates", {"prefix": "DOC-"})]:
        result, out = run_tool(tmp_path, tool, [src], params)
        with out_pdf(result, out) as doc:
            assert doc.page_count == 4


def test_layout(tmp_path):
    src = make_pdf(tmp_path / "a.pdf", pages=5)
    result, out = run_tool(tmp_path, "pdf.n_up", [src], {"per_sheet": 4})
    with out_pdf(result, out) as doc: assert doc.page_count == 2
    result, out = run_tool(tmp_path, "pdf.booklet", [src])
    with out_pdf(result, out) as doc: assert doc.page_count == 4
    for params in [{"mode": "crop", "amount": 10}, {"mode": "margins", "amount": 36}, {"mode": "resize_a5"}]:
        result, out = run_tool(tmp_path, "pdf.crop_margins", [src], params)
        with out_pdf(result, out) as doc: assert doc.page_count == 5
    result, out = run_tool(tmp_path, "pdf.flatten", [src], {"dpi": 100})
    with out_pdf(result, out) as doc:
        assert doc.page_count == 5 and "secretword" not in doc[0].get_text()


def test_redact_permanent(tmp_path):
    src = make_pdf(tmp_path / "a.pdf")
    result, out = run_tool(tmp_path, "pdf.redact", [src], {"text": "secretword"})
    with out_pdf(result, out) as doc:
        assert "secretword" not in doc[0].get_text()
    result, _ = run_tool(tmp_path, "pdf.redact", [src], {"text": "notthere"})
    assert not result["ok"]


def test_compare_interleave_guidance_and_real(tmp_path):
    a = make_pdf(tmp_path / "a.pdf", pages=2, prefix="Alpha")
    b = make_pdf(tmp_path / "b.pdf", pages=2, prefix="Beta")
    result, _ = run_tool(tmp_path, "pdf.compare", [a])
    assert not result["ok"] and "دو تا PDF" in result["message_fa"]
    result, out = run_tool(tmp_path, "pdf.compare", [a, b])
    assert result["ok"] and "شباهت" in (out / result["outputs"][0]["path"]).read_text(encoding="utf-8")
    result, out = run_tool(tmp_path, "pdf.interleave", [a, b])
    with out_pdf(result, out) as doc:
        assert doc.page_count == 4
        assert "Alpha 1" in doc[0].get_text() and "Beta 2" in doc[1].get_text()


def test_inspect_plus_with_attachment(tmp_path):
    src = make_pdf(tmp_path / "a.pdf")
    result, out = run_tool(tmp_path, "pdf.inspect_plus", [src])
    assert result["ok"] and len(result["outputs"]) == 2
    report = (out / result["outputs"][0]["path"]).read_text(encoding="utf-8")
    assert "فونت‌ها" in report and "پیوست‌ها: ۱" in report


def test_from_images_and_text(tmp_path):
    img = tmp_path / "x.png"; Image.new("RGB", (800, 600), (11, 79, 92)).save(img)
    result, out = run_tool(tmp_path, "pdf.from_images", [img])
    with out_pdf(result, out) as doc: assert doc.page_count == 1
    txt = tmp_path / "input.txt"; txt.write_text("# عنوان\nسلام دنیا، این یک متن فارسی است.\nHello world", encoding="utf-8")
    result, out = run_tool(tmp_path, "pdf.from_text", [txt], {"markdown": True})
    with out_pdf(result, out) as doc: assert doc.page_count >= 1


def test_office_html_and_to_html(tmp_path):
    html_file = tmp_path / "page.html"
    html_file.write_text("<html><body><h1>سلام</h1><script>alert(1)</script>"
                         "<img src='https://example.com/x.png'><p>متن</p></body></html>", encoding="utf-8")
    result, out = run_tool(tmp_path, "pdf.office_to_pdf", [html_file])
    with out_pdf(result, out) as doc: assert doc.page_count >= 1
    src = make_pdf(tmp_path / "a.pdf", pages=2)
    result, out = run_tool(tmp_path, "pdf.to_html", [src])
    assert result["ok"]
    assert "صفحه ۱" in (out / result["outputs"][0]["path"]).read_text(encoding="utf-8")


def test_restrict_and_change_password(tmp_path):
    src = make_pdf(tmp_path / "a.pdf", pages=2)
    result, out = run_tool(tmp_path, "pdf.restrict", [src], {"preset": "view_only"})
    assert result["ok"]
    reader = PdfReader(str(out / result["outputs"][0]["path"]))
    assert reader.is_encrypted
    enc, enc_out = run_tool(tmp_path, "pdf.encrypt", [src], {"user_password": "oldpass1"})
    assert enc["ok"]
    enc_path = enc_out / enc["outputs"][0]["path"]
    bad, _ = run_tool(tmp_path, "pdf.change_password", [enc_path],
                      {"old_password": "wrong", "new_password": "newpass1"})
    assert not bad["ok"]
    good, good_out = run_tool(tmp_path, "pdf.change_password", [enc_path],
                              {"old_password": "oldpass1", "new_password": "newpass1"})
    assert good["ok"]
    reader = PdfReader(str(good_out / good["outputs"][0]["path"]))
    assert reader.decrypt("newpass1")
