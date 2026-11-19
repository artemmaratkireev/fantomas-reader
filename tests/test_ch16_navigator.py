from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import build_library_sqlite as builder


class Chapter16Tests(unittest.TestCase):
    def test_partition_and_hints(self):
        data = builder.validate_and_load_chapter(ROOT, 16)
        self.assertEqual(len(data["parts"]), 18)
        fragments = [f for part in data["parts"] for f in part["fragments"]]
        tokens = [builder.TOKEN_RE.findall(f["original"]) for f in fragments]
        lengths = list(map(len, tokens))
        self.assertEqual((len(fragments), sum(lengths)), (396, 3947))
        self.assertLessEqual(max(lengths), 15)
        self.assertGreater(sum(8 <= n <= 12 for n in lengths), len(fragments) / 2)
        self.assertEqual(sum(f["sceneBreakBefore"] for f in fragments), 3)
        self.assertEqual(set(data["glossary"]), {
            builder.normalize_token(word) for group in tokens for word in group
        })
        for pronunciation, meaning in data["glossary"].values():
            self.assertIn("\u0301", pronunciation)
            self.assertRegex(meaning, "[А-Яа-яЁё]")

    def test_shipped_database_matches_reviewed_json(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "library.sqlite"
            numbers = sorted(int(p.parent.name[2:]) for p in
                             (ROOT / "content/books/le-pendu-de-londres/navigator").glob("ch[0-9][0-9][0-9]/meta.json"))
            builder.build_sqlite([builder.validate_and_load_chapter(ROOT, n) for n in numbers], target)
            with sqlite3.connect(target) as fresh, sqlite3.connect(ROOT / "app/public/library.sqlite") as shipped:
                self.assertEqual(list(fresh.iterdump()), list(shipped.iterdump()))
