import copy
import hashlib
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import compile_content as compiler
import content_packages as packages
import test_content_selection as selection_tests


class ContentCompilerTests(unittest.TestCase):
    def setUp(self):
        self.fixture = selection_tests.ContentSelectionTests()
        self.fixture.setUp()
        self.addCleanup(self.fixture.doCleanups)
        self.root = self.fixture.root
        self.data = copy.deepcopy(self.fixture.data)
        self.source = self.fixture.fixture.source
        book = packages.read_json(self.root / "books/test-book/book.json")
        book.update(title="Test book", authors=["Test author"])
        self.fixture.write("books/test-book/book.json", book)
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.output = Path(self.temp.name) / "artifacts"

    def build(self):
        result = compiler.compile_release(self.root, self.output)
        return result, packages.read_json(self.output / "content-release.json")

    def double_source(self):
        body = packages.source_body(self.source.read_text(encoding="utf-8"))
        self.source.write_text("# Test chapter\n" + body + " " + body, encoding="utf-8")
        first = copy.deepcopy(self.data)
        first["source"]["sha256"] = hashlib.sha256(self.source.read_bytes()).hexdigest()
        second = copy.deepcopy(first)
        second["partNumber"] = 2
        second["source"].update(start=len(body) + 1, end=2 * len(body) + 1)
        return first, second

    def legacy(self, first):
        nav = "books/test-book/navigator/ch001/"
        self.fixture.write(nav + "meta.json", {"bookId": "test-book", "chapterId": "test-book-ch001", "chapterNumber": 1, "partCount": 1, "inProgress": True, "titleFr": "Test chapter", "titleRu": "Тестовая глава"})
        self.fixture.write(nav + "parts/part-01.json", {key: first[key] for key in ("partNumber", "connectionNotes", "fragments")})
        self.fixture.write(nav + "glossary.json", first["glossary"])

    def test_package_only_database_and_metadata(self):
        result, metadata = self.build()
        self.assertEqual(result["partCount"], 1)
        self.assertTrue(metadata["chapters"][0]["complete"])
        self.assertEqual(len(metadata["vocabulary"][0]["words"]), 10)
        with sqlite3.connect(self.output / "library.sqlite") as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM fragments").fetchone()[0], 22)
            self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
            self.assertEqual(db.execute("PRAGMA user_version").fetchone()[0], 2)

    def test_append_preserves_legacy_and_scopes_glossary(self):
        first, second = self.double_source()
        self.legacy(first)
        second["glossary"]["maison"][1] = "Контекст второй части"
        self.fixture.release([self.fixture.store(second)])
        _, metadata = self.build()
        self.assertEqual(metadata["chapters"][0]["partCount"], 2)
        self.assertTrue(metadata["chapters"][0]["complete"])
        with sqlite3.connect(self.output / "library.sqlite") as db:
            self.assertEqual(db.execute("SELECT meaning FROM glossary WHERE token='maison'").fetchone()[0], first["glossary"]["maison"][1])
            self.assertEqual(db.execute("SELECT meaning FROM part_glossary WHERE part_number=2 AND token='maison'").fetchone()[0], "Контекст второй части")
            self.assertEqual(db.execute("SELECT original FROM fragments WHERE part_number=1 AND fragment_index=1").fetchone()[0], first["fragments"][0]["original"])
            self.assertEqual(db.execute("SELECT title_ru FROM chapters").fetchone()[0], "Тестовая глава")

    def test_empty_selection_keeps_legacy(self):
        self.legacy(self.data)
        self.fixture.release([])
        result, metadata = self.build()
        self.assertEqual(result["partCount"], 1)
        self.assertEqual(metadata["packages"], [])
        self.assertEqual(metadata["vocabulary"], [])

    def test_gap_does_not_replace_existing_artifacts(self):
        _, second = self.double_source()
        self.fixture.release([self.fixture.store(second)])
        self.output.mkdir()
        old = self.output / "library.sqlite"
        old.write_bytes(b"previous artifact")
        with self.assertRaisesRegex(ValueError, "append"):
            self.build()
        self.assertEqual(old.read_bytes(), b"previous artifact")

    def test_legacy_replacement_is_rejected(self):
        self.legacy(self.data)
        with self.assertRaisesRegex(ValueError, "replacements"):
            self.build()
        self.assertFalse(self.output.exists())

    def test_boundary_must_match_legacy_prefix(self):
        first, second = self.double_source()
        self.legacy(first)
        second["source"].update(start=0, end=first["source"]["end"])
        self.fixture.release([self.fixture.store(second)])
        with self.assertRaisesRegex(ValueError, "published source prefix"):
            self.build()

    def test_partial_chapter_is_not_marked_complete(self):
        first, second = self.double_source()
        self.fixture.release([self.fixture.store(first)])
        _, metadata = self.build()
        self.assertFalse(metadata["chapters"][0]["complete"])
        self.fixture.release([self.fixture.store(first), self.fixture.store(second)])
        _, metadata = self.build()
        self.assertTrue(metadata["chapters"][0]["complete"])

    def test_sources_cannot_be_output_directories(self):
        for path in [self.root, self.root / "generated", self.root.parent]:
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, "separate"):
                compiler.compile_release(self.root, path)

    def test_same_inputs_produce_identical_database_and_metadata(self):
        _, metadata = self.build()
        original = (self.output / "library.sqlite").read_bytes()
        second_output = Path(self.temp.name) / "second"
        compiler.compile_release(self.root, second_output)
        self.assertEqual(original, (second_output / "library.sqlite").read_bytes())
        self.assertEqual(metadata, packages.read_json(second_output / "content-release.json"))
        self.assertEqual(metadata["librarySha256"], hashlib.sha256(original).hexdigest())

    def test_two_catalog_books_can_be_compiled(self):
        catalog = packages.read_json(self.root / "catalog.json")
        catalog["books"].append({"id": "other-book", "manifest": "books/other-book/book.json"})
        self.fixture.write("catalog.json", catalog)
        self.fixture.write("books/other-book/book.json", {"id": "other-book", "title": "Other book", "authors": ["Other author"], "originalLanguage": "fr", "chapters": [{"id": "other-book-ch001", "number": 1, "texts": {"fr": "chapter.md"}}]})
        (self.root / "books/other-book/chapter.md").write_bytes(self.source.read_bytes())
        other = copy.deepcopy(self.data)
        other.update(bookId="other-book", chapterId="other-book-ch001")
        other["source"]["path"] = "books/other-book/chapter.md"
        self.fixture.release([self.fixture.store(self.data), self.fixture.store(other)])
        result, _ = self.build()
        self.assertEqual(result["chapterCount"], 2)
        with sqlite3.connect(self.output / "library.sqlite") as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM books").fetchone()[0], 2)

    def test_no_personal_history_tables_or_source_writes(self):
        before = self.source.read_bytes()
        self.build()
        self.assertEqual(before, self.source.read_bytes())
        with sqlite3.connect(self.output / "library.sqlite") as db:
            names = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        self.assertFalse(names & {"attempts", "sessions", "visits", "exam_attempts"})
