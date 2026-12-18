from __future__ import annotations

import hashlib
import json
import stat
import uuid
import zipfile
from pathlib import Path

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
        "job_id": 11,
        "tool_id": tool_id,
        "input_paths": [str(path) for path in (inputs or [])],
        "params": params or {},
        "limits": limits or {},
    }
    return execute_job_payload(payload, out), out


def make_zip(path: Path, entries: list[tuple[str, bytes]]) -> Path:
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, data in entries:
            archive.writestr(name, data)
    return path


def make_png_bytes() -> bytes:
    from io import BytesIO

    from PIL import Image

    image = Image.new("RGB", (24, 16), (20, 120, 220))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


# file.inspect


def test_file_inspect_detects_real_type_by_magic_not_extension(tmp_path: Path) -> None:
    disguised_png = tmp_path / "picture.bin"
    disguised_png.write_bytes(make_png_bytes())
    result, out = run_tool(tmp_path, "file.inspect", [disguised_png])
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["detected_mime"] == "image/png"
    assert details["extension"] == "bin"
    assert details["size_bytes"] == disguised_png.stat().st_size
    assert details["sha256"] == hashlib.sha256(disguised_png.read_bytes()).hexdigest()
    saved = json.loads((out / result["outputs"][0]["path"]).read_text(encoding="utf-8"))
    assert saved["detected_mime"] == "image/png"

    persian_text = tmp_path / "یادداشت.txt"
    persian_text.write_text("این یک یادداشت فارسی است.\n", encoding="utf-8")
    text_result, _ = run_tool(tmp_path, "file.inspect", [persian_text])
    assert text_result["ok"] is True
    assert text_result["report"]["details"]["detected_mime"] == "text/plain"
    assert text_result["report"]["details"]["extension"] == "txt"


def test_file_inspect_recognizes_zip_container_documents(tmp_path: Path) -> None:
    docx_like = tmp_path / "document.bin"
    make_zip(
        docx_like,
        [
            ("[Content_Types].xml", b"<Types/>"),
            ("word/document.xml", b"<w:document/>"),
        ],
    )
    result, _ = run_tool(tmp_path, "file.inspect", [docx_like])
    assert result["ok"] is True
    assert result["report"]["details"]["detected_mime"] == (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )

    plain_zip = tmp_path / "plain.zip"
    make_zip(plain_zip, [("file.txt", b"hello")])
    zip_result, _ = run_tool(tmp_path, "file.inspect", [plain_zip])
    assert zip_result["report"]["details"]["detected_mime"] == "application/zip"


# file.hash


def test_file_hash_subset_report_and_streaming_values(tmp_path: Path) -> None:
    path = tmp_path / "sample.bin"
    data = bytes(range(256)) * 5000 + b"anjamino-tail"
    path.write_bytes(data)
    result, out = run_tool(tmp_path, "file.hash", [path], {"algorithms": ["sha256", "md5", "sha256"]})
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["algorithms"] == ["sha256", "md5"]
    assert details["hashes"] == {
        "sha256": hashlib.sha256(data).hexdigest(),
        "md5": hashlib.md5(data).hexdigest(),
    }
    assert details["size_bytes"] == len(data)
    report_text = (out / result["outputs"][0]["path"]).read_text(encoding="utf-8")
    assert f"sha256: {hashlib.sha256(data).hexdigest()}" in report_text
    assert f"md5: {hashlib.md5(data).hexdigest()}" in report_text
    assert "file: sample.bin" in report_text


def test_file_hash_defaults_to_all_algorithms_and_rejects_invalid(tmp_path: Path) -> None:
    path = tmp_path / "sample.txt"
    data = b"hash me"
    path.write_bytes(data)
    result, _out = run_tool(tmp_path, "file.hash", [path], {})
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["algorithms"] == ["md5", "sha1", "sha256", "sha512"]
    for algorithm in details["algorithms"]:
        assert details["hashes"][algorithm] == hashlib.new(algorithm, data).hexdigest()

    for algorithms in (["crc32"], [], "sha256", [123]):
        bad, _ = run_tool(tmp_path, "file.hash", [path], {"algorithms": algorithms})
        assert bad["ok"] is False and bad["error_code"] == "INVALID_INPUT", algorithms


# file.zip_create, file.zip_list, file.zip_extract


def test_zip_create_list_extract_roundtrip_with_persian_names(tmp_path: Path) -> None:
    first_dir = tmp_path / "one"
    second_dir = tmp_path / "two"
    first_dir.mkdir()
    second_dir.mkdir()
    persian = first_dir / "گزارش.txt"
    persian.write_bytes("محتوای گزارش اول\n".encode("utf-8"))
    notes = tmp_path / "notes.txt"
    notes.write_bytes(b"notes content" * 100)
    duplicate_basename = second_dir / "گزارش.txt"
    duplicate_basename.write_bytes("محتوای گزارش دوم\n".encode("utf-8"))

    created, out = run_tool(
        tmp_path,
        "file.zip_create",
        [persian, notes, duplicate_basename],
        {"compression_level": 6},
    )
    assert created["ok"] is True
    archive_path = out / created["outputs"][0]["path"]
    assert created["outputs"][0]["mime_type"] == "application/zip"
    assert created["outputs"][0]["kind"] == "archive"
    with zipfile.ZipFile(archive_path, "r") as archive:
        assert archive.namelist() == ["گزارش.txt", "notes.txt", "گزارش-1.txt"]
        assert archive.read("گزارش.txt").decode("utf-8") == "محتوای گزارش اول\n"

    listed, list_out = run_tool(tmp_path, "file.zip_list", [archive_path])
    assert listed["ok"] is True
    details = listed["report"]["details"]
    assert details["file_count"] == 3
    assert details["entry_count"] == 3
    assert details["total_uncompressed_bytes"] == persian.stat().st_size + notes.stat().st_size + duplicate_basename.stat().st_size
    assert details["total_compressed_bytes"] == sum(entry["compressed_bytes"] for entry in details["entries"])
    assert {entry["name"] for entry in details["entries"]} == {"گزارش.txt", "notes.txt", "گزارش-1.txt"}
    assert json.loads((list_out / listed["outputs"][0]["path"]).read_text(encoding="utf-8"))["file_count"] == 3

    extracted, extract_out = run_tool(tmp_path, "file.zip_extract", [archive_path])
    assert extracted["ok"] is True
    extract_details = extracted["report"]["details"]
    assert extract_details["file_count"] == 3
    assert extract_details["extracted_bytes"] == details["total_uncompressed_bytes"]
    directory = extract_details["output_directory"]
    assert directory.startswith("گزارش-archive-extracted")
    assert (extract_out / directory).is_dir()
    assert len(extracted["outputs"]) == 3
    by_name = {output["path"]: output for output in extracted["outputs"]}
    assert f"{directory}/گزارش.txt" in by_name
    assert f"{directory}/notes.txt" in by_name
    assert f"{directory}/گزارش-1.txt" in by_name
    assert (extract_out / directory / "گزارش.txt").read_text(encoding="utf-8") == "محتوای گزارش اول\n"
    for output in extracted["outputs"]:
        assert output["size_bytes"] == (extract_out / output["path"]).stat().st_size

    # Extracting again into the same out-dir must choose a new directory.
    second_extract, _ = run_tool(tmp_path, "file.zip_extract", [archive_path], out=extract_out)
    assert second_extract["ok"] is True
    assert second_extract["report"]["details"]["output_directory"] != directory
    assert (extract_out / directory / "notes.txt").read_bytes() == b"notes content" * 100
    assert (extract_out / second_extract["report"]["details"]["output_directory"] / "notes.txt").read_bytes() == b"notes content" * 100


def test_zip_extract_rejects_traversal_absolute_and_backslash_paths(tmp_path: Path) -> None:
    for index, bad_name in enumerate(
        [
            "../evil.txt",
            "../../evil.txt",
            "/absolute.txt",
            "..\\evil.txt",
            "folder/../../evil.txt",
            "C:/evil.txt",
            "C:\\evil.txt",
            "folder//double.txt",
            "./dot.txt",
        ]
    ):
        archive_path = make_zip(tmp_path / f"bad-{index}.zip", [(bad_name, b"evil payload")])
        result, out = run_tool(tmp_path, "file.zip_extract", [archive_path])
        assert result["ok"] is False, bad_name
        assert result["error_code"] == "INVALID_INPUT", (bad_name, result)
        assert list(out.iterdir()) == [], bad_name
        assert not (tmp_path / "evil.txt").exists()
        assert not (out / "evil.txt").exists()
        assert not (out / "absolute.txt").exists()


def test_zip_extract_rejects_symlink_and_device_entries(tmp_path: Path) -> None:
    symlink_zip = tmp_path / "symlink.zip"
    with zipfile.ZipFile(symlink_zip, "w") as archive:
        info = zipfile.ZipInfo("link.txt")
        info.external_attr = (stat.S_IFLNK | 0o777) << 16
        archive.writestr(info, "/etc/passwd")
    result, out = run_tool(tmp_path, "file.zip_extract", [symlink_zip])
    assert result["ok"] is False and result["error_code"] == "INVALID_INPUT"
    assert "پیوند نمادین" in result["message_fa"]
    assert list(out.iterdir()) == []

    device_zip = tmp_path / "device.zip"
    with zipfile.ZipFile(device_zip, "w") as archive:
        info = zipfile.ZipInfo("null-device")
        info.external_attr = (stat.S_IFCHR | 0o600) << 16
        archive.writestr(info, "data")
    device_result, device_out = run_tool(tmp_path, "file.zip_extract", [device_zip])
    assert device_result["ok"] is False and device_result["error_code"] == "INVALID_INPUT"
    assert "فایل‌های خاص" in device_result["message_fa"]
    assert list(device_out.iterdir()) == []


def test_zip_extract_rejects_duplicate_and_conflicting_paths(tmp_path: Path) -> None:
    duplicates = tmp_path / "duplicates.zip"
    make_zip(duplicates, [("Report.txt", b"one"), ("report.TXT", b"two")])
    result, out = run_tool(tmp_path, "file.zip_extract", [duplicates])
    assert result["ok"] is False and result["error_code"] == "INVALID_INPUT"
    assert list(out.iterdir()) == []

    conflict = tmp_path / "conflict.zip"
    make_zip(conflict, [("folder", b"i am a file"), ("folder/inside.txt", b"nested")])
    conflict_result, conflict_out = run_tool(tmp_path, "file.zip_extract", [conflict])
    assert conflict_result["ok"] is False and conflict_result["error_code"] == "INVALID_INPUT"
    assert list(conflict_out.iterdir()) == []


def test_zip_extract_guards_against_zip_bombs_and_file_count(tmp_path: Path) -> None:
    bomb = tmp_path / "bomb.zip"
    make_zip(bomb, [("zeros.bin", b"\x00" * (2 * 1024 * 1024)), ("small.txt", b"small")])

    too_big, out = run_tool(
        tmp_path,
        "file.zip_extract",
        [bomb],
        limits={"max_extracted_bytes": 1024},
    )
    assert too_big["ok"] is False and too_big["error_code"] == "LIMIT_EXCEEDED"
    assert too_big["details"]["max_extracted_bytes"] == 1024
    assert list(out.iterdir()) == []

    too_many, count_out = run_tool(
        tmp_path,
        "file.zip_extract",
        [bomb],
        limits={"max_archive_files": 1},
    )
    assert too_many["ok"] is False and too_many["error_code"] == "LIMIT_EXCEEDED"
    assert too_many["details"]["max_archive_files"] == 1
    assert list(count_out.iterdir()) == []

    oversized_input, input_out = run_tool(tmp_path, "file.zip_list", [bomb], limits={"max_input_bytes": 10})
    assert oversized_input["ok"] is False and oversized_input["error_code"] == "LIMIT_EXCEEDED"
    assert list(input_out.iterdir()) == []

    too_many_entries, list_out = run_tool(tmp_path, "file.zip_list", [bomb], limits={"max_archive_files": 1})
    assert too_many_entries["ok"] is False and too_many_entries["error_code"] == "LIMIT_EXCEEDED"
    assert list(list_out.iterdir()) == []


def test_zip_tools_reject_invalid_inputs_and_parameters(tmp_path: Path) -> None:
    not_zip = tmp_path / "not.zip"
    not_zip.write_text("this is not a zip archive", encoding="utf-8")
    listed, _ = run_tool(tmp_path, "file.zip_list", [not_zip])
    assert listed["ok"] is False and listed["error_code"] == "INVALID_INPUT"
    extracted, out = run_tool(tmp_path, "file.zip_extract", [not_zip])
    assert extracted["ok"] is False and extracted["error_code"] == "INVALID_INPUT"
    assert list(out.iterdir()) == []

    path = tmp_path / "file.txt"
    path.write_bytes(b"content")
    empty_create, _ = run_tool(tmp_path, "file.zip_create", [], {})
    assert empty_create["ok"] is False and empty_create["error_code"] == "INVALID_INPUT"
    bad_level, _ = run_tool(tmp_path, "file.zip_create", [path], {"compression_level": 10})
    assert bad_level["ok"] is False and bad_level["error_code"] == "INVALID_INPUT"


# file.rename


def test_file_rename_sanitizes_preserves_persian_and_keeps_input_untouched(tmp_path: Path) -> None:
    source = tmp_path / "گزارش مالی.txt"
    original_bytes = "داده اصلی گزارش\n".encode("utf-8")
    source.write_bytes(original_bytes)
    requested = "نسخهٔ نهایی: گزارش?.txt"
    result, out = run_tool(tmp_path, "file.rename", [source], {"new_name": requested})
    assert result["ok"] is True
    details = result["report"]["details"]
    assert details["requested_name"] == requested
    assert details["sanitized_name"] == "نسخهٔ نهایی_ گزارش_.txt"
    assert details["changed_by_sanitization"] is True
    assert details["output_name"] == "نسخهٔ نهایی_ گزارش_.txt"
    output = result["outputs"][0]
    assert output["mime_type"] == "text/plain"
    assert output["kind"] == "text"
    assert (out / output["path"]).read_bytes() == original_bytes
    assert source.read_bytes() == original_bytes
    assert source.name == "گزارش مالی.txt"


def test_file_rename_strips_paths_handles_reserved_names_and_collisions(tmp_path: Path) -> None:
    source = tmp_path / "input.txt"
    source.write_text("rename payload", encoding="utf-8")

    traversal, traversal_out = run_tool(tmp_path, "file.rename", [source], {"new_name": "../../etc/passwd"})
    assert traversal["ok"] is True
    assert traversal["outputs"][0]["name"] == "passwd"
    assert (traversal_out / "passwd").is_file()
    assert not (tmp_path / "passwd").exists()

    reserved, _ = run_tool(tmp_path, "file.rename", [source], {"new_name": "CON.txt"})
    assert reserved["ok"] is True
    assert reserved["outputs"][0]["name"] == "_CON.txt"

    shared_out = tmp_path / "shared-rename-out"
    shared_out.mkdir()
    first, _ = run_tool(tmp_path, "file.rename", [source], {"new_name": "renamed.txt"}, out=shared_out)
    second, _ = run_tool(tmp_path, "file.rename", [source], {"new_name": "renamed.txt"}, out=shared_out)
    assert first["outputs"][0]["name"] == "renamed.txt"
    assert second["outputs"][0]["name"] == "renamed-1.txt"
    assert (shared_out / "renamed.txt").read_text(encoding="utf-8") == "rename payload"
    assert (shared_out / "renamed-1.txt").read_text(encoding="utf-8") == "rename payload"

    for invalid_name in ("???", "", "   ", None):
        bad, _ = run_tool(tmp_path, "file.rename", [source], {"new_name": invalid_name})
        assert bad["ok"] is False and bad["error_code"] == "INVALID_INPUT", invalid_name


def test_file_rename_does_not_overwrite_input_when_out_dir_is_input_dir(tmp_path: Path) -> None:
    source = tmp_path / "same-name.txt"
    source.write_text("original", encoding="utf-8")
    result, _ = run_tool(tmp_path, "file.rename", [source], {"new_name": "same-name.txt"}, out=tmp_path)
    assert result["ok"] is True
    assert result["outputs"][0]["name"] != "same-name.txt"
    assert result["outputs"][0]["name"] == "same-name-1.txt"
    assert source.read_text(encoding="utf-8") == "original"
