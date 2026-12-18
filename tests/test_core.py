import io
import unittest

from PIL import Image

from anjamino import (
    InputKind, PipelineStep, artifact_from_bytes, artifact_from_text,
    build_registry, run_pipeline,
)


class CoreTests(unittest.TestCase):
    def setUp(self):
        self.registry = build_registry()

    def test_registry_has_foundation_tools(self):
        self.assertGreaterEqual(len(self.registry.all()), 25)
        self.assertTrue(self.registry.search("فشرده"))

    def test_detect_json_and_format(self):
        artifact = artifact_from_text('{"b":1,"a":2}')
        self.assertEqual(artifact.kind, InputKind.JSON)
        result = self.registry.run("dev.json_format", artifact, {"sort_keys": True})
        self.assertLess(result.data.index('"a"'), result.data.index('"b"'))

    def test_detect_pdf_by_magic_not_name(self):
        artifact = artifact_from_bytes(b"%PDF-1.7\n...", "photo.jpg")
        self.assertEqual(artifact.kind, InputKind.PDF)

    def test_text_pipeline(self):
        artifact = artifact_from_text("  Hello   World \n\nHello World\n")
        result = run_pipeline(self.registry, artifact, [
            PipelineStep("text.clean"),
            PipelineStep("text.dedupe_lines"),
            PipelineStep("text.case", {"mode": "snake"}),
        ])
        self.assertEqual(result.data, "hello_world")

    def test_url_clean(self):
        artifact = artifact_from_text("https://example.com/a?utm_source=x&id=7&fbclid=y")
        result = self.registry.run("dev.url_clean", artifact)
        self.assertEqual(result.data, "https://example.com/a?id=7")

    def test_zip_round_trip(self):
        artifact = artifact_from_bytes(b"hello", "note.txt")
        archive = self.registry.run("file.zip_create", artifact)
        listing = self.registry.run("file.zip_list", archive)
        self.assertIn("note.txt", listing.data)
        extracted = self.registry.run(
            "file.zip_extract", archive, {"member": "note.txt"})
        self.assertEqual(extracted.data, b"hello")

    def test_image_compress_and_resize(self):
        buffer = io.BytesIO()
        Image.new("RGB", (400, 200), "red").save(buffer, format="PNG")
        artifact = artifact_from_bytes(buffer.getvalue(), "red.png")
        self.assertEqual(artifact.kind, InputKind.IMAGE)
        resized = self.registry.run("image.resize", artifact, {"width": 100})
        self.assertEqual((resized.metadata["width"], resized.metadata["height"]), (100, 50))
        compressed = self.registry.run(
            "image.compress", artifact, {"format": "webp", "quality": 70})
        self.assertEqual(compressed.filename, "red.webp")
        self.assertLess(len(compressed.data), len(buffer.getvalue()))


if __name__ == "__main__":
    unittest.main()
