from pathlib import Path
import sqlite3
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

import build_library_sqlite as builder  # noqa: E402


class Chapter15NavigatorTests(unittest.TestCase):
    def test_source_reconstruction_and_counts(self):
        data = builder.validate_and_load_chapter(ROOT, 15)
        self.assertEqual(data["meta"]["chapterId"], "le-pendu-de-londres-ch015")
        self.assertEqual(len(data["parts"]), 21)
        total_fragments = sum(len(p["fragments"]) for p in data["parts"])
        self.assertEqual(total_fragments, 462)
        for part_idx, part in enumerate(data["parts"], 1):
            self.assertEqual(part["partNumber"], part_idx)
            self.assertEqual(len(part["fragments"]), 22)
            for frag_idx, frag in enumerate(part["fragments"], 1):
                self.assertEqual(frag["index"], frag_idx)
        # Scene break *** before Part 20 fragment 8
        self.assertTrue(data["parts"][19]["fragments"][7]["sceneBreakBefore"])

    def test_glossary_hint_coverage_and_stress_marks(self):
        data = builder.validate_and_load_chapter(ROOT, 15)
        glossary = data["glossary"]
        self.assertEqual(len(glossary), 1523)
        unstressed_allowed = {"ce", "de", "je", "le", "me", "ne", "que", "se", "te", "la", "les", "the"}
        for token, (pron, meaning) in glossary.items():
            self.assertTrue(pron.strip(), f"Empty pronunciation for {token}")
            self.assertTrue(meaning.strip(), f"Empty meaning for {token}")
            if token not in unstressed_allowed:
                self.assertIn("\u0301", pron, f"Missing stress mark U+0301 for {token}: {pron}")

    def test_sqlite_database_integrity_and_scope(self):
        db_path = ROOT / "app" / "public" / "library.sqlite"
        self.assertTrue(db_path.is_file(), "library.sqlite must exist")
        conn = sqlite3.connect(str(db_path))
        try:
            integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(integrity, "ok")
            fk_errors = conn.execute("PRAGMA foreign_key_check").fetchall()
            self.assertEqual(fk_errors, [])

            books = conn.execute("SELECT id FROM books").fetchall()
            self.assertEqual(books, [("le-pendu-de-londres",)])

            chapter = ("le-pendu-de-londres-ch015",)
            chapters = conn.execute("SELECT id, chapter_number, part_count FROM chapters WHERE id=?", chapter).fetchall()
            self.assertEqual(chapters, [("le-pendu-de-londres-ch015", 15, 21)])

            part_count = conn.execute("SELECT COUNT(*) FROM parts WHERE chapter_id=?", chapter).fetchone()[0]
            self.assertEqual(part_count, 21)

            frag_count = conn.execute("SELECT COUNT(*) FROM fragments WHERE chapter_id=?", chapter).fetchone()[0]
            self.assertEqual(frag_count, 462)

            glossary_count = conn.execute("SELECT COUNT(*) FROM glossary WHERE chapter_id=?", chapter).fetchone()[0]
            self.assertEqual(glossary_count, 1523)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
