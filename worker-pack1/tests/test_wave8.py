import io, json, subprocess, sys, zipfile
from pathlib import Path
import pymupdf
from PIL import Image, ImageDraw

def _run(tmp_path, tool_id, srcs, params=None):
    if not isinstance(srcs, list): srcs = [srcs] if srcs else []
    out = tmp_path / "out"; out.mkdir(exist_ok=True)
    job = tmp_path / "job.json"
    job.write_text(json.dumps({"job_id": 1, "tool_id": tool_id,
        "input_paths": [str(s) for s in srcs], "params": params or {},
        "limits": {"timeout_seconds": 120}}))
    proc = subprocess.run([sys.executable, "-m", "anjamino_worker", "run",
        "--job", str(job), "--out-dir", str(out)], capture_output=True, text=True,
        env={"PYTHONPATH": str(Path(__file__).parents[1] / "src"), "PATH": "/usr/bin:/bin"})
    return proc, json.loads((out / "result.json").read_text())

def _img(tmp_path):
    p = tmp_path / "photo.png"
    im = Image.new("RGB", (400, 300), (200, 220, 230)); d = ImageDraw.Draw(im)
    d.rectangle([150, 100, 250, 200], fill=(200, 30, 30)); d.text((300, 270), "WM", fill=(120,120,120))
    im.save(p); return p

def _pdf(tmp_path):
    p = tmp_path / "doc.pdf"; doc = pymupdf.open()
    page = doc.new_page(); page.insert_text((72, 72), "Hello Anjamino SECRETWM", fontsize=14)
    pix = pymupdf.Pixmap(io.BytesIO(_png_bytes())); page.insert_image(pymupdf.Rect(72,120,172,220), pixmap=pix)
    doc.new_page().insert_text((72,72), "Page two", fontsize=14)
    doc.save(p); doc.close(); return p

def _png_bytes():
    b = io.BytesIO(); Image.new("RGB", (50,50), (11,79,92)).save(b, "PNG"); return b.getvalue()

def test_image_wave8(tmp_path):
    img = _img(tmp_path)
    for tool, params in [("image.redact", {"mode":"black"}), ("image.redact", {"mode":"pixelate","region":"10,10,40,30"}),
                         ("image.watermark_remove", {}), ("image.sprite_sheet", {})]:
        proc, result = _run(tmp_path, tool, img, params)
        assert result["ok"], (tool, result)
    z = tmp_path / "icons.zip"
    with zipfile.ZipFile(z, "w") as zf:
        for n in ("a","b","c"): zf.writestr(f"{n}.png", _png_bytes())
    proc, result = _run(tmp_path, "image.sprite_sheet", z)
    assert result["ok"], result

def test_pdf_wave8(tmp_path):
    pdf = _pdf(tmp_path)
    for tool, params in [("pdf.sign", {"text":"محمد عرب"}), ("pdf.watermark_remove", {"text":"SECRETWM"}),
                         ("pdf.extract_images", {}), ("pdf.presentation", {})]:
        proc, result = _run(tmp_path, tool, pdf, params)
        assert result["ok"], (tool, result)
        assert result["outputs"]

def test_design_wave8(tmp_path):
    for tool, params in [("design.noise_texture", {"size":256}), ("design.pattern_image", {"mode":"checker","size":256})]:
        proc, result = _run(tmp_path, tool, None, params)
        assert result["ok"], (tool, result)
    font = Path("/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf")
    if font.exists():
        proc, result = _run(tmp_path, "design.font_inspect", font)
        assert result["ok"], result
