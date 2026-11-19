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
    def test_only_part_one_with_complete_hints(self):
        data = builder.validate_and_load_chapter(ROOT, 17)
        part, = data["parts"]
        self.assertEqual(part["partNumber"], 1)
        self.assertTrue(data["meta"]["inProgress"])
        self.assertEqual(len(part["fragments"]), 22)
        self.assertTrue(part["fragments"][-1]["original"].endswith(
            "et il me semble que j’adorerais être détective…"
        ))
        self.assertFalse(any(f["sceneBreakBefore"] for f in part["fragments"]))
        self.assertEqual(set(data["glossary"]), {
            builder.normalize_token(word) for f in part["fragments"]
            for word in builder.TOKEN_RE.findall(f["original"])
        })
        for fragment in part["fragments"]:
            self.assertIn("\u0301", fragment["pronunciation"])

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
            part_path = root / nav / "parts/part-01.json"
            part = json.loads(part_path.read_text(encoding="utf-8"))
            part["fragments"][0]["original"] = part["fragments"][0]["original"].replace("?", "!")
            part_path.write_text(json.dumps(part), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "does not match the opening"):
                builder.validate_and_load_chapter(root, 17)
