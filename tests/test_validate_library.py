import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from validate_library import validate


class LibraryValidationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.directory = self.root / "content/books/example"
        self.directory.mkdir(parents=True)
        (self.directory / "01.fr.md").write_text("## 1 – Exemple\n\nTexte.\n", encoding="utf-8")
        (self.directory / "image.png").write_bytes(b"fixture")
        self.catalog = {"schemaVersion": 1, "books": [{"id": "example", "manifest": "books/example/book.json"}]}
        self.book = {"schemaVersion": 1, "id": "example", "title": "Example", "authors": ["Author"],
                     "originalLanguage": "fr", "availableTextLanguages": ["fr"],
                     "chapterTitleSource": "first-markdown-heading", "chapters": [
                         {"id": "example-ch001", "number": 1, "texts": {"fr": "01.fr.md"},
                          "attachments": [{"type": "image", "path": "image.png"}]}]}

    def check(self):
        (self.root / "content/catalog.json").write_text(json.dumps(self.catalog), encoding="utf-8")
        (self.directory / "book.json").write_text(json.dumps(self.book), encoding="utf-8")
        return validate(self.root)

    def test_valid_library(self):
        self.assertEqual(self.check(), {"books": 1, "chapters": 1})

    def test_invalid_cases(self):
        original = copy.deepcopy(self.book)
        for case in ("missing_text", "missing_image", "duplicate_id", "wrong_number", "missing_language", "escape", "version"):
            with self.subTest(case=case):
                self.book = copy.deepcopy(original)
                chapter = self.book["chapters"][0]
                if case == "missing_text": chapter["texts"]["fr"] = "missing.md"
                if case == "missing_image": chapter["attachments"][0]["path"] = "missing.png"
                if case == "duplicate_id": chapter["id"] = "example"
                if case == "wrong_number": chapter["number"] = 2
                if case == "missing_language": self.book["availableTextLanguages"].append("ru")
                if case == "escape": chapter["texts"]["fr"] = "../outside.md"
                if case == "version": self.book["schemaVersion"] = 2
                with self.assertRaises(ValueError): self.check()

    def test_missing_heading(self):
        (self.directory / "01.fr.md").write_text("No heading", encoding="utf-8")
        with self.assertRaises(ValueError): self.check()

    def test_duplicate_book(self):
        self.catalog["books"].append(copy.deepcopy(self.catalog["books"][0]))
        with self.assertRaises(ValueError): self.check()


if __name__ == "__main__":
    unittest.main()
