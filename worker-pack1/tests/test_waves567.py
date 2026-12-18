import json, subprocess, sys, zipfile
from pathlib import Path
from PIL import Image

def _run(tmp_path, tool_id, srcs, params=None):
    if not isinstance(srcs, list): srcs = [srcs]
    out = tmp_path / "out"; out.mkdir(exist_ok=True)
    job = tmp_path / "job.json"
    job.write_text(json.dumps({"job_id": 1, "tool_id": tool_id,
        "input_paths": [str(s) for s in srcs], "params": params or {},
        "limits": {"timeout_seconds": 120}}))
    proc = subprocess.run([sys.executable, "-m", "anjamino_worker", "run",
        "--job", str(job), "--out-dir", str(out)], capture_output=True, text=True,
        env={"PYTHONPATH": str(Path(__file__).parents[1] / "src"), "PATH": "/usr/bin:/bin"})
    return proc, json.loads((out / "result.json").read_text())

def _zip(tmp_path):
    z = tmp_path / "in.zip"
    with zipfile.ZipFile(z, "w") as zf:
        zf.writestr("a/one.txt", "سلام")
        zf.writestr("b/two.txt", "سلام")
        zf.writestr("b/three.txt", "دنیا")
    return z

def test_file_tools(tmp_path):
    z = _zip(tmp_path)
    for tool, params in [("file.zip_browse", {}), ("file.duplicate_finder", {}),
                         ("file.hex_view", {}), ("file.batch_rename_zip", {"pattern": "doc-{n}"})]:
        proc, result = _run(tmp_path, tool, z, params)
        assert result["ok"], (tool, result)
        assert result["outputs"]

def test_data_tools(tmp_path):
    csv_file = tmp_path / "data.csv"
    csv_file.write_text("name,price,city\nعلی,۱۰۰,تهران\nسارا,200,مشهد\nعلی,۱۰۰,تهران\n", encoding="utf-8")
    for tool, params in [("data.analyze", {}), ("data.transform", {"mode": "sort", "column": "price"}),
                         ("data.transform", {"mode": "dedupe"}),
                         ("data.transform", {"mode": "to_tsv"}),
                         ("data.transform", {"mode": "filter", "column": "city", "value": "تهران"})]:
        proc, result = _run(tmp_path, tool, csv_file, params)
        assert result["ok"], (tool, params, result)
    j1 = tmp_path / "a.json"; j1.write_text('{"name":"علی","age":30}')
    j2 = tmp_path / "b.json"; j2.write_text('{"name":"علی","age":31}')
    for params, srcs in [({"mode": "schema"}, j1), ({"mode": "validate"}, j1),
                         ({"mode": "stats"}, j1), ({"mode": "diff"}, [j1, j2])]:
        proc, result = _run(tmp_path, "data.json_tools", srcs, params)
        assert result["ok"], (params, result)

def test_business_and_security(tmp_path):
    text = ("فروشنده: فروشگاه لئو | خریدار: محمد | شماره: ۱۲۳\n"
            "کیف چرم | ۲ | ۵۰۰۰۰۰\nبند ساعت | ۱ | ۱۵۰۰۰۰\nمالیات: ۱۰")
    proc, result = _run(tmp_path, "business.documents", [], {"kind": "invoice", "text": text})
    assert result["ok"], result
    assert result["report"]["details"]["total_toman"] == 1265000
    assert result["outputs"][0]["name"].endswith(".pdf")
    proc, result = _run(tmp_path, "security.text_redact", [],
                        {"text": "ایمیل a@b.com موبایل 09123456789 کارت 6037-9911-2233-4455"})
    assert result["ok"], result
    body = (tmp_path / "out" / result["outputs"][0]["path"]).read_text()
    assert "a@b.com" not in body and "09123456789" not in body

def test_qr_barcode_code_contact(tmp_path):
    for tool, params in [("qr.wifi_vcard", {"mode": "wifi", "text": "HomeNet | رمز123"}),
                         ("qr.wifi_vcard", {"mode": "vcard", "text": "محمد | 09120000000 | a@b.com"}),
                         ("barcode.generate", {"kind": "code128", "text": "LEOACC-123"}),
                         ("barcode.generate", {"kind": "ean13", "text": "590123412345"}),
                         ("barcode.generate", {"kind": "upc", "text": "03600029145"}),
                         ("code.to_image", {"text": "print('سلام')\n# انجامینو"})]:
        proc, result = _run(tmp_path, tool, [], params)
        assert result["ok"], (tool, params, result)
    imgs = []
    for i, color in enumerate(["red", "green", "blue", "gold"]):
        p = tmp_path / f"img{i}.png"
        Image.new("RGB", (200, 150), color).save(p)
        imgs.append(p)
    proc, result = _run(tmp_path, "image.contact_sheet", imgs, {"cols": 2})
    assert result["ok"], result
