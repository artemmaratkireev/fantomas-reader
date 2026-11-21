import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("content_packages", ROOT / "tools/content_packages.py")
packages = importlib.util.module_from_spec(spec)
spec.loader.exec_module(packages)


class ContentPackageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "books/test-book/chapter.md"
        self.source.parent.mkdir(parents=True)
        words = ["maison", "porte", "fenêtre", "livre", "table", "chaise", "rue", "ville", "jour", "nuit"]
        self.data = {
            "schemaVersion": 1, "bookId": "test-book", "chapterId": "test-book-ch001", "partNumber": 1,
            "source": {"path": "books/test-book/chapter.md", "sha256": "", "start": 0, "end": 1},
            "connectionNotes": ["A synthetic test fixture, not publication content."],
            "fragments": [{"index": i, "original": " ".join(words) + ".", "pronunciation": "произношени́е", "translation": "Перевод.", "explanation": "A fixture explanation.", "sceneBreakBefore": i == 12} for i in range(1, 23)],
            "glossary": {word: ["зву́к", "Значение"] for word in words},
            "vocabulary": [{"original": word, "pronunciation": "зву́к", "translation": "Meaning " + chr(65 + i), "reverseAnswer": word} for i, word in enumerate(words)],
        }
        self.sync_source()

    def sync_source(self):
        chunks = []
        for f in self.data["fragments"]:
            if f["sceneBreakBefore"]:
                chunks.append("***")
            chunks.append(f["original"])
        self.source.write_text("# Test chapter\n\n" + "\n\n".join(chunks), encoding="utf-8")
        raw = self.source.read_bytes()
        self.data["source"]["sha256"] = hashlib.sha256(raw).hexdigest()
        self.data["source"]["end"] = len(packages.source_body(raw.decode()))

    def check(self):
        return packages.validate_package(self.data, self.root)

    def test_valid_package_and_review(self):
        result = self.check()
        self.assertEqual(result["fragmentCount"], 22)
        self.assertEqual(result["wordCount"], 220)
        self.assertEqual(result["glossaryCount"], 10)
        review = packages.render_review(self.data)
        self.assertEqual(review.count("## Fragment "), 22)
        self.assertIn(self.data["source"]["sha256"], review)
        self.assertIn("Expected reverse answer: maison", review)
        self.assertIn("Scene break before", review)

    def test_review_binds_the_package_not_only_the_source(self):
        before = packages.package_digest(self.data)
        self.data["fragments"][0]["translation"] = "Исправленный перевод."
        after = packages.package_digest(self.data)
        self.assertNotEqual(before, after)
        self.assertIn(after, packages.render_review(self.data))
        self.assertEqual(self.check()["packageSha256"], after)

    def test_source_hash_and_exact_text(self):
        self.source.write_text("changed", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "hash mismatch"):
            self.check()
        self.sync_source()
        self.data["fragments"][0]["original"] += "!"
        with self.assertRaisesRegex(ValueError, "exact source range"):
            self.check()

    def test_count_indexes_and_empty_fields(self):
        original = copy.deepcopy(self.data)
        for mutate in [lambda d: d["fragments"].pop(), lambda d: d["fragments"][0].update(index=True), lambda d: d["fragments"][0].update(translation=" ")]:
            self.data = copy.deepcopy(original)
            mutate(self.data)
            with self.assertRaises(ValueError):
                self.check()

    def test_glossary_must_cover_exact_tokens(self):
        del self.data["glossary"]["porte"]
        with self.assertRaisesRegex(ValueError, "coverage mismatch"):
            self.check()
        self.data["glossary"]["porte"] = ["по́рт", "Дверь"]
        self.data["glossary"]["invented"] = ["зву́к", "Лишнее"]
        with self.assertRaisesRegex(ValueError, "coverage mismatch"):
            self.check()

    def test_unknown_fields_and_boolean_numbers(self):
        for key, value in [("schemaVersion", True), ("partNumber", True), ("published", True)]:
            data = copy.deepcopy(self.data)
            data[key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                packages.validate_package(data, self.root)

    def test_source_path_and_symlink_escape(self):
        for path in ["../private.md", "/private.md", "books/test-book/../chapter.md", "books/other/chapter.md", "books/test-book/http:file.md"]:
            self.data["source"]["path"] = path
            with self.subTest(path=path), self.assertRaises(ValueError):
                self.check()
        self.data["source"]["path"] = "books/test-book/escape.md"
        with tempfile.TemporaryDirectory() as outside:
            external = Path(outside) / "private.md"
            external.write_text("private")
            (self.source.parent / "escape.md").symlink_to(external)
            with self.assertRaisesRegex(ValueError, "escapes"):
                self.check()

    def test_length_exception_is_required(self):
        self.data["fragments"][0]["original"] += " maison porte table chaise jour nuit"
        self.sync_source()
        with self.assertRaisesRegex(ValueError, "length exception"):
            self.check()
        self.data["editorialExceptions"] = [{"fragmentIndex": 1, "kind": "length", "reason": "Synthetic exception for validator testing."}]
        self.assertTrue(self.check()["warnings"])

    def test_reverse_answers_and_ambiguous_prompts(self):
        original = copy.deepcopy(self.data)
        self.data["vocabulary"][0]["reverseAnswer"] = "not-in-source"
        with self.assertRaisesRegex(ValueError, "reverseAnswer"):
            self.check()
        self.data = copy.deepcopy(original)
        self.data["vocabulary"][1]["translation"] = self.data["vocabulary"][0]["translation"]
        with self.assertRaisesRegex(ValueError, "Ambiguous reverse"):
            self.check()
        self.data["vocabulary"][1]["reversePrompt"] = "A distinct contextual prompt"
        self.check()

    def test_vocabulary_count_and_source_support(self):
        original = copy.deepcopy(self.data)
        self.data["vocabulary"].pop()
        with self.assertRaisesRegex(ValueError, "ten vocabulary"):
            self.check()
        self.data = original
        self.data["vocabulary"][0]["original"] = "invented"
        with self.assertRaisesRegex(ValueError, "not found"):
            self.check()

    def test_forward_alternatives_must_be_usable(self):
        for i, entry in enumerate(self.data["vocabulary"]):
            entry["translation"] = "x" * (i + 1)
        with self.assertRaisesRegex(ValueError, "forward-exam"):
            self.check()

    def test_duplicate_json_keys_rejected(self):
        path = self.root / "duplicate.json"
        path.write_text('{"schemaVersion": 1, "schemaVersion": 2}')
        with self.assertRaisesRegex(ValueError, "Duplicate JSON key"):
            packages.read_json(path)

    def test_unicode_tokens_and_range_boundaries(self):
        self.assertEqual(packages.words("c’est dix-huit e\u0301cole ***"), ["c’est", "dix-huit", "e\u0301cole"])
        self.data["source"]["start"] = 1
        with self.assertRaisesRegex(ValueError, "boundaries"):
            self.check()

    def test_cli_review_and_failure_without_partial_reviews(self):
        path = self.root / "part.json"
        path.write_text(json.dumps(self.data, ensure_ascii=False), encoding="utf-8")
        command = [sys.executable, str(ROOT / "tools/content_packages.py"), str(path), "--content-root", str(self.root)]
        review_dir = self.root / "review"
        result = subprocess.run(command + ["--review-dir", str(review_dir)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(len(list(review_dir.glob("*.md"))), 1)
        invalid = self.root / "invalid.json"
        invalid.write_text("{}")
        rejected = self.root / "rejected"
        result = subprocess.run(command + [str(invalid), "--review-dir", str(rejected)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 1)
        self.assertFalse(rejected.exists())
