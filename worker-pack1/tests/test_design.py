import json, zipfile
from pathlib import Path
from PIL import Image
from anjamino_worker.registry import execute_job_payload

def run(tmp_path, tool, inputs, params=None):
    out = tmp_path / "out"; out.mkdir(exist_ok=True)
    return execute_job_payload({"job_id": 1, "tool_id": tool,
        "input_paths": [str(p) for p in inputs], "params": params or {}}, out), out

def photo(tmp_path, name="p.png", color=(200, 60, 40), size=(120, 90)):
    p = tmp_path / name; Image.new("RGB", size, color).save(p); return p

def gradient(tmp_path):
    img = Image.new("RGB", (120, 90))
    px = img.load()
    for y in range(90):
        for x in range(120): px[x, y] = (x * 2, y * 2, 128)
    p = tmp_path / "g.png"; img.save(p); return p

def test_effects_all(tmp_path):
    src = gradient(tmp_path)
    for fx in ["grayscale","sepia","invert","duotone","posterize","threshold","emboss","edge",
               "sketch","halftone","pixelate","colorize","vignette","grain","blur","sharpen",
               "gamma","hue","solarize"]:
        res, out = run(tmp_path, "image.effects", [src], {"effect": fx})
        assert res["ok"] is True, (fx, res)
        assert (out / res["outputs"][0]["path"]).is_file()

def test_border_rounded_circle(tmp_path):
    src = photo(tmp_path)
    for mode in ["border", "rounded", "circle"]:
        res, _ = run(tmp_path, "image.border_frame", [src], {"mode": mode})
        assert res["ok"] is True, res
    res, _ = run(tmp_path, "image.border_frame", [src], {"mode": "circle"})
    assert res["report"]["details"]["mode"] == "circle"

def test_split_combine_compare(tmp_path):
    a, b = photo(tmp_path, "a.png"), photo(tmp_path, "b.png", (10, 200, 90))
    res, _ = run(tmp_path, "image.split_grid", [a], {"cols": 3, "rows": 2})
    assert res["ok"] is True and len(res["outputs"]) == 6
    res, _ = run(tmp_path, "image.combine", [a, b], {"mode": "stack"})
    assert res["ok"] is True
    res, _ = run(tmp_path, "image.combine", [a], {})
    assert res["ok"] is False and "دو عکس" in res["message_fa"]
    res, _ = run(tmp_path, "image.compare", [a, b], {})
    assert res["ok"] is True and res["report"]["details"]["changed_percent"] > 90
    res, _ = run(tmp_path, "image.compare", [a], {})
    assert res["ok"] is False

def test_palette_ascii_blindness(tmp_path):
    src = gradient(tmp_path)
    res, out = run(tmp_path, "image.palette", [src], {"count": 5})
    assert res["ok"] is True and len(res["report"]["details"]["colors"]) == 5
    assert "--color-1" in (out / res["outputs"][1]["path"]).read_text()
    res, out = run(tmp_path, "image.ascii", [src], {"width": 40})
    assert res["ok"] is True
    assert len((out / res["outputs"][0]["path"]).read_text().splitlines()) > 5
    for kind in ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"]:
        res, _ = run(tmp_path, "image.color_blindness", [src], {"kind": kind})
        assert res["ok"] is True, res

def test_background_modes(tmp_path):
    white = Image.new("RGB", (100, 100), (255, 255, 255))
    for x in range(30, 70):
        for y in range(30, 70): white.putpixel((x, y), (20, 20, 20))
    p = tmp_path / "w.png"; white.save(p)
    for mode in ["white", "solid", "signature"]:
        res, out = run(tmp_path, "image.background_remove", [p], {"mode": mode})
        assert res["ok"] is True, res
        img = Image.open(out / res["outputs"][0]["path"])
        assert img.mode == "RGBA" and img.getpixel((2, 2))[3] < 30
    green = Image.new("RGB", (100, 100), (0, 200, 0))
    for x in range(30, 70):
        for y in range(30, 70): green.putpixel((x, y), (180, 120, 90))
    g = tmp_path / "gr.png"; green.save(g)
    res, out = run(tmp_path, "image.background_remove", [g], {"mode": "green"})
    assert res["ok"] is True
    assert Image.open(out / res["outputs"][0]["path"]).getpixel((2, 2))[3] < 30

def test_meme_caption_text_persian(tmp_path):
    src = photo(tmp_path, size=(400, 300))
    res, _ = run(tmp_path, "image.meme_caption", [src], {"mode": "meme", "top": "سلام دنیا", "bottom": "انجامینو"})
    assert res["ok"] is True, res
    res, _ = run(tmp_path, "image.meme_caption", [src], {"mode": "caption", "text": "کپشن فارسی"})
    assert res["ok"] is True, res
    res, _ = run(tmp_path, "image.meme_caption", [src], {"mode": "text", "text": "Hello"})
    assert res["ok"] is True, res
    res, _ = run(tmp_path, "image.meme_caption", [src], {})
    assert res["ok"] is False

def test_favicon_placeholder_mockup_social(tmp_path):
    src = photo(tmp_path, size=(256, 256))
    res, out = run(tmp_path, "image.favicon_icons", [src], {"mode": "favicon"})
    assert res["ok"] is True
    ico = Image.open(out / res["outputs"][0]["path"]); assert ico.format == "ICO"
    res, out = run(tmp_path, "image.favicon_icons", [src], {"mode": "app"})
    assert res["ok"] is True
    with zipfile.ZipFile(out / res["outputs"][0]["path"]) as z:
        assert "icon-512x512.png" in z.namelist()
    res, out = run(tmp_path, "image.placeholder", [], {"width": 320, "height": 200, "text": "سلام"})
    assert res["ok"] is True
    assert Image.open(out / res["outputs"][0]["path"]).size == (320, 200)
    for kind in ["browser", "phone"]:
        res, _ = run(tmp_path, "image.mockup", [src], {"kind": kind})
        assert res["ok"] is True, res
    for preset, size in [("instagram_post", (1080, 1080)), ("instagram_story", (1080, 1920)),
                         ("youtube_thumb", (1280, 720)), ("og", (1200, 630)), ("profile", (800, 800))]:
        res, out = run(tmp_path, "social.resize", [src], {"preset": preset})
        assert res["ok"] is True, res
        assert Image.open(out / res["outputs"][0]["path"]).size == size

SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"><!-- c --><metadata>x</metadata><rect x="5" y="5" width="60" height="40" fill="#0B4F5C"/><circle cx="70" cy="50" r="18" fill="#E39A2D"/><path d="M10 70 L50 70 L30 45 Z" fill="#17323A"/></svg>'

def test_svg_modes_and_safety(tmp_path):
    p = tmp_path / "a.svg"; p.write_text(SVG)
    res, out = run(tmp_path, "design.svg", [p], {"mode": "png", "width": 200})
    assert res["ok"] is True, res
    assert Image.open(out / res["outputs"][0]["path"]).size == (200, 160)
    res, out = run(tmp_path, "design.svg", [p], {"mode": "optimize"})
    assert res["ok"] is True and res["report"]["details"]["after"] < res["report"]["details"]["before"]
    assert "metadata" not in (out / res["outputs"][0]["path"]).read_text()
    res, _ = run(tmp_path, "design.svg", [p], {"mode": "inspect"})
    assert res["ok"] is True and res["report"]["details"]["shapes"] == 3
    bad = tmp_path / "bad.svg"; bad.write_text(SVG.replace("</svg>", "<script>alert(1)</script></svg>"))
    res, _ = run(tmp_path, "design.svg", [bad], {"mode": "png"})
    assert res["ok"] is False
