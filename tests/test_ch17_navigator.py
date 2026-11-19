import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
BOOK = Path("content/books/le-pendu-de-londres")
sys.path.insert(0, str(ROOT / "tools"))
import build_library_sqlite as builder


class Chapter17Tests(unittest.TestCase):
    def test_two_published_parts_with_complete_hints(self):
        data = builder.validate_and_load_chapter(ROOT, 17)
        self.assertEqual(data["meta"]["partCount"], 2)
        self.assertTrue(data["meta"]["inProgress"])
        self.assertEqual([p["partNumber"] for p in data["parts"]], [1, 2])
        first, second = data["parts"]
        self.assertEqual(first["fragments"][-1]["original"],
                         "et il me semble que j’adorerais être détective…")
        self.assertEqual(second["fragments"][0]["original"],
                         "— Monsieur Sigissimons, qui vous a dit que j’étais de la police ?")
        self.assertEqual(second["fragments"][-1]["original"],
                         "la maîtresse de ce pauvre Garrick.")
        fragments = [f for part in data["parts"] for f in part["fragments"]]
        self.assertEqual(len(fragments), 44)
        for part in data["parts"]:
            self.assertEqual(len(part["fragments"]), 22)
            self.assertEqual([f["index"] for f in part["fragments"]], list(range(1, 23)))
            self.assertTrue(part["connectionNotes"])
        self.assertFalse(any(f["sceneBreakBefore"] for f in fragments))
        self.assertEqual(set(data["glossary"]), {
            builder.normalize_token(word) for f in fragments
            for word in builder.TOKEN_RE.findall(f["original"])
        })
        for fragment in fragments:
            self.assertIn("\u0301", fragment["pronunciation"])
        for pronunciation, meaning in data["glossary"].values():
            self.assertIn("\u0301", pronunciation)
            self.assertRegex(meaning, "[А-Яа-яЁё]")

    def test_prefix_requires_explicit_opt_in_and_exact_opening(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            nav = BOOK / "navigator/ch017"
            shutil.copytree(ROOT / nav, root / nav)
            chapter_dir = root / BOOK / "chapters"
            chapter_dir.mkdir(parents=True)
            source, = (ROOT / BOOK / "chapters").glob("17-*.fr.md")
            shutil.copy(source, chapter_dir)
            meta_path = root / nav / "meta.json"
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
            del meta["inProgress"]
            meta_path.write_text(json.dumps(meta), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "does not match source markdown"):
                builder.validate_and_load_chapter(root, 17)
            meta["inProgress"] = True
            meta_path.write_text(json.dumps(meta), encoding="utf-8")
            for number in (1, 2):
                part_path = root / nav / "parts" / f"part-{number:02d}.json"
                original = part_path.read_text(encoding="utf-8")
                part = json.loads(original)
                part["fragments"][0]["original"] += " !"
                part_path.write_text(json.dumps(part), encoding="utf-8")
                with self.subTest(part=number):
                    with self.assertRaisesRegex(ValueError, "does not match the opening"):
                        builder.validate_and_load_chapter(root, 17)
                part_path.write_text(original, encoding="utf-8")
