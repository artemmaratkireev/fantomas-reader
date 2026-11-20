import copy
import hashlib
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import content_packages as packages
import content_selection as selection
import test_content_packages as package_tests


class ContentSelectionTests(unittest.TestCase):
    def setUp(self):
        self.fixture = package_tests.ContentPackageTests()
        self.fixture.setUp()
        self.addCleanup(self.fixture.doCleanups)
        self.root = self.fixture.root
        self.data = self.fixture.data
        self.write("catalog.json", {"schemaVersion": 1, "books": [{"id": "test-book", "manifest": "books/test-book/book.json"}]})
        self.write("books/test-book/book.json", {"id": "test-book", "originalLanguage": "fr", "chapters": [{"id": "test-book-ch001", "number": 1, "texts": {"fr": "chapter.md"}}]})
        self.entries = [self.store(self.data)]
        self.release(self.entries)

    def write(self, path, value):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")

    def store(self, data):
        path = "packages/" + data["bookId"] + "/" + data["chapterId"] + "/part-" + format(data["partNumber"], "02d") + ".json"
        self.write(path, data)
        return {"path": path, "sha256": packages.package_digest(data)}

    def release(self, entries):
        self.write("release.json", {"schemaVersion": 1, "packages": entries})

    def test_empty_release_ignores_unselected_drafts(self):
        self.write("packages/invalid-draft.json", {})
        self.release([])
        self.assertEqual(selection.load_selection(self.root)["packages"], [])

    def test_exact_pin_and_report(self):
        result = selection.load_selection(self.root)
        self.assertEqual(result["packages"][0]["data"], self.data)
        report = selection.selection_report(result)
        self.assertEqual(report["selectedPackageCount"], 1)
        self.assertEqual(report["packages"][0]["sha256"], self.entries[0]["sha256"])
        self.assertNotIn("data", report["packages"][0])

    def test_content_change_invalidates_approval_pin(self):
        self.data["fragments"][0]["translation"] = "Новая редакция."
        self.store(self.data)
        with self.assertRaisesRegex(ValueError, "hash mismatch"):
            selection.load_selection(self.root)

    def test_duplicate_and_unsafe_paths(self):
        self.release(self.entries * 2)
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            selection.load_selection(self.root)
        for path in ["../private.json", "packages/../../private.json", "/private.json"]:
            self.release([{"path": path, "sha256": "0" * 64}])
            with self.subTest(path=path), self.assertRaises(ValueError):
                selection.load_selection(self.root)

    def test_catalog_identity_and_source_are_checked(self):
        data = copy.deepcopy(self.data)
        data["chapterId"] = "unknown-chapter"
        self.release([self.store(data)])
        with self.assertRaisesRegex(ValueError, "not registered"):
            selection.load_selection(self.root)
        data = copy.deepcopy(self.data)
        alternate = self.root / "books/test-book/alternate.md"
        alternate.write_bytes(self.fixture.source.read_bytes())
        data["source"]["path"] = "books/test-book/alternate.md"
        self.release([self.store(data)])
        with self.assertRaisesRegex(ValueError, "catalog source"):
            selection.load_selection(self.root)

    def test_path_must_match_identity(self):
        wrong = "packages/renamed.json"
        self.write(wrong, self.data)
        self.release([{"path": wrong, "sha256": packages.package_digest(self.data)}])
        with self.assertRaisesRegex(ValueError, "canonical identity"):
            selection.load_selection(self.root)

    def test_consecutive_parts_and_exact_ranges(self):
        body = packages.source_body(self.fixture.source.read_text(encoding="utf-8"))
        self.fixture.source.write_text("# Test chapter\n" + body + " " + body, encoding="utf-8")
        digest = hashlib.sha256(self.fixture.source.read_bytes()).hexdigest()
        first = copy.deepcopy(self.data)
        first["source"]["sha256"] = digest
        second = copy.deepcopy(first)
        second["partNumber"] = 2
        second["source"]["start"] = len(body) + 1
        second["source"]["end"] = 2 * len(body) + 1
        self.release([self.store(second), self.store(first)])
        result = selection.load_selection(self.root)
        self.assertEqual([item["data"]["partNumber"] for item in result["packages"]], [1, 2])
        second["source"]["start"] = 0
        second["source"]["end"] = len(body)
        self.release([self.store(first), self.store(second)])
        with self.assertRaisesRegex(ValueError, "gap or overlap"):
            selection.load_selection(self.root)
        second["partNumber"] = 3
        self.release([self.store(first), self.store(second)])
        with self.assertRaisesRegex(ValueError, "consecutive"):
            selection.load_selection(self.root)

    def test_release_structure_and_pin_format(self):
        self.write("release.json", {"schemaVersion": True, "packages": []})
        with self.assertRaisesRegex(ValueError, "schemaVersion"):
            selection.load_selection(self.root)
        self.release([{"path": self.entries[0]["path"], "sha256": "invalid"}])
        with self.assertRaisesRegex(ValueError, "Invalid package pin"):
            selection.load_selection(self.root)

    def test_committed_schema_parses_as_json(self):
        schema = json.loads((ROOT / "schemas/content-package.schema.json").read_text(encoding="utf-8"))
        self.assertEqual(schema["properties"]["schemaVersion"]["const"], 1)
        self.assertEqual(schema["properties"]["fragments"]["minItems"], 22)
        self.assertEqual(schema["properties"]["vocabulary"]["minItems"], 10)
        self.assertEqual(schema["$defs"]["text"]["pattern"], r"\S")
