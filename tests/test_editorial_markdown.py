import hashlib
import importlib.util
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
spec = importlib.util.spec_from_file_location("editorial_importer", ROOT / "tools/import_editorial_markdown.py")
importer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(importer)


def field(name, value):
    return "#### " + name + "\n\n" + value + "\n\n"


def fixture():
    pool = ["maison", "porte", "fenêtre", "livre", "table", "chaise", "rue", "ville", "jour", "nuit"]
    sentence = " ".join(pool) + "."
    value = "# Part Language Content\n\nTemplate version: 1\n\n## Metadata\n\n"
    for key, text in zip(["Book", "Book ID", "Chapter", "Chapter ID", "Part", "Source"], ["Test", "test-book", "1 Test", "test-book-ch001", "1", "content/books/test-book/chapter.md"]):
        value += "- " + key + ": " + text + "\n"
    value += "\n## Boundaries and Connections\n\n"
    for key, text in zip(importer.BOUNDARIES, ["Start of chapter", sentence, sentence, "End of chapter", "Synthetic connection."]):
        value += "### " + key + "\n\n" + text + "\n\n"
    value += "## Study Fragments\n\n"
    for i in range(1, 23):
        value += "### Fragment " + str(i) + "\n\n"
        for key, text in zip(importer.FRAGMENT_FIELDS, ["No", sentence, "произношени́е", "Перевод.", "Пояснение."]):
            value += field(key, text)
    value += "## Complete Hint Glossary\n\n"
    for i, word in enumerate(pool, 1):
        value += "### Hint " + str(i) + "\n\n"
        for key, text in zip(importer.HINT_FIELDS, [word, "зву́к", "Значение."]):
            value += field(key, text)
    value += "## Exam Vocabulary\n\n"
    for i, word in enumerate(pool, 1):
        value += "### Exam Word " + str(i) + "\n\n"
        for key, text in zip(importer.EXAM_FIELDS, [word, "зву́к", "Meaning " + chr(64 + i), "Prompt " + chr(64 + i), word]):
            value += field(key, text)
    value += "## Editorial Exceptions\n\nNone\n\n## Questions for Approval\n\nNone\n"
    return value, sentence


def content_snapshot(root):
    content = root / "content"
    return {p.relative_to(content).as_posix(): p.read_bytes()
            for p in content.rglob("*") if p.is_file()}


def compile_editorial_batch(root):
    results = []
    with tempfile.TemporaryDirectory() as directory:
        staged = Path(directory)
        shutil.copytree(root / "content", staged / "content")
        paths = sorted((staged / "content/editorial").glob("*/*/part-*.md"),
                       key=lambda p: (p.parent.as_posix(), int(p.stem[5:])))
        for path in paths:
            before = content_snapshot(staged)
            data, report = importer.convert(path, staged)
            if content_snapshot(staged) != before:
                raise AssertionError("Importer modified content during dry run")
            results.append((path.relative_to(staged), data, report))
            # Only the disposable copy receives packages needed by later parts.
            output = staged / report["outputPath"]
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return results


class EditorialMarkdownTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.path = self.root / "content/editorial/test-book/test-book-ch001/part-01.md"
        self.path.parent.mkdir(parents=True)
        self.value, self.sentence = fixture()
        self.source = self.root / "content/books/test-book/chapter.md"
        self.source.parent.mkdir(parents=True)
        self.source.write_text("# Test\n\n" + " ".join([self.sentence] * 22), encoding="utf-8")

    def convert(self, value=None):
        self.path.write_text(self.value if value is None else value, encoding="utf-8")
        return importer.convert(self.path, self.root)

    def test_valid_deterministic_conversion_and_provenance(self):
        data, report = self.convert()
        self.assertEqual((data, report), self.convert())
        self.assertEqual(report["wordCount"], 220)
        self.assertEqual(report["glossaryCount"], 10)
        self.assertEqual(data["fragments"][0]["translation"], "Перевод.")
        self.assertEqual(report["editorialSha256"], hashlib.sha256(self.path.read_bytes()).hexdigest())

    def test_strict_structure(self):
        for old, new in [("Template version: 1", "Template version: 2"), ("## Metadata", "## Other"), ("### Fragment 22", "### Fragment 23"), ("#### Translation", "#### Translation typo"), ("### Exam Word 10", "### Exam Word 11")]:
            with self.subTest(old=old), self.assertRaises(ValueError):
                self.convert(self.value.replace(old, new, 1))

    def test_empty_placeholder_fence_and_unresolved_questions(self):
        for old, new in [("Перевод.", ""), ("Перевод.", "[Translation]"), ("Перевод.", "```text\nvalue\n```"), ("## Questions for Approval\n\nNone", "## Questions for Approval\n\nPending")]:
            with self.subTest(new=new), self.assertRaises(ValueError):
                self.convert(self.value.replace(old, new, 1))

    def test_missing_and_duplicate_hint(self):
        missing = re.sub(r"### Hint 10\n.*?(?=## Exam Vocabulary)", "", self.value, flags=re.S)
        with self.assertRaisesRegex(ValueError, "Missing exam hint"):
            self.convert(missing)
        duplicate = self.value.replace("#### Source Form\n\nporte", "#### Source Form\n\nmaison", 1)
        with self.assertRaisesRegex(ValueError, "Duplicate normalized hint"):
            self.convert(duplicate)

    def test_bad_exam_answer_and_pronunciation(self):
        for value in [self.value.replace("#### Reverse Exam Answer\n\nmaison", "#### Reverse Exam Answer\n\nporte", 1), self.value.replace("#### Reverse Exam Answer\n\nmaison", "#### Reverse Exam Answer\n\nla maison", 1), self.value.replace("#### Pronunciation\n\nзву́к", "#### Pronunciation\n\nзвуки́", 1)]:
            with self.subTest(value=value[-100:]), self.assertRaises(ValueError):
                self.convert(value)

    def test_source_and_boundary_mismatches(self):
        for old, new in [("#### Original\n\nmaison", "#### Original\n\nmaisons"), ("### Start of This Part\n\nmaison", "### Start of This Part\n\nporte"), ("### End of This Part\n\nmaison", "### End of This Part\n\nporte"), ("### Start of the Next Part\n\nEnd of chapter", "### Start of the Next Part\n\nmissing")]:
            with self.subTest(old=old), self.assertRaises(ValueError):
                self.convert(self.value.replace(old, new, 1))

    def test_metadata_and_path_security(self):
        for old, new in [("Part: 1", "Part: 0"), ("Book ID: test-book", "Book ID: ../bad"), ("content/books/test-book/chapter.md", "content/books/test-book/../chapter.md"), ("content/books/test-book/chapter.md", "content/books/other/chapter.md")]:
            with self.subTest(new=new), self.assertRaises(ValueError):
                self.convert(self.value.replace(old, new, 1))
        other = self.root / "content/editorial/test-book/test-book-ch001/part-02.md"
        other.write_text(self.value)
        with self.assertRaisesRegex(ValueError, "path does not match"):
            importer.convert(other, self.root)

    def test_source_symlink_escape(self):
        outside = self.root.parent / (self.root.name + "-outside.md")
        outside.write_text("private")
        self.addCleanup(lambda: outside.unlink(missing_ok=True))
        self.source.unlink()
        self.source.symlink_to(outside)
        with self.assertRaisesRegex(ValueError, "escapes"):
            self.convert()

    def test_scene_break_and_editorial_exception(self):
        self.source.write_text("# Test\n\n*** " + " ".join([self.sentence] * 22))
        value = self.value.replace("Fragment\n\nNo", "Fragment\n\nYes", 1)
        value = value.replace("## Editorial Exceptions\n\nNone", "## Editorial Exceptions\n\n### Exception 1\n\n" + field("Fragment", "1") + field("Type", "Source Ambiguity") + field("Justification", "Retained source form."))
        data, _ = self.convert(value)
        self.assertTrue(data["fragments"][0]["sceneBreakBefore"])
        self.assertEqual(data["editorialExceptions"][0]["kind"], "source-ambiguity")

    def test_previous_package_continuity(self):
        self.source.write_text("# Test\n\n" + " ".join([self.sentence] * 44))
        first = self.value.replace("### Start of the Next Part\n\nEnd of chapter", "### Start of the Next Part\n\n" + self.sentence)
        data, report = self.convert(first)
        previous = self.root / report["outputPath"]
        previous.parent.mkdir(parents=True)
        previous.write_text(json.dumps(data, ensure_ascii=False))
        self.path = self.path.with_name("part-02.md")
        second = self.value.replace("- Part: 1", "- Part: 2").replace("### End of the Previous Part\n\nStart of chapter", "### End of the Previous Part\n\n" + self.sentence)
        result, _ = self.convert(second)
        self.assertEqual(result["source"]["start"], data["source"]["end"] + 1)
        previous.unlink()
        with self.assertRaisesRegex(ValueError, "Previous canonical package"):
            self.convert(second)

    def test_batch_compiles_two_unpublished_parts_without_repository_writes(self):
        self.source.write_text("# Test\n\n" + " ".join([self.sentence] * 44), encoding="utf-8")
        first = self.value.replace("### Start of the Next Part\n\nEnd of chapter",
                                   "### Start of the Next Part\n\n" + self.sentence)
        second = self.value.replace("- Part: 1", "- Part: 2").replace(
            "### End of the Previous Part\n\nStart of chapter",
            "### End of the Previous Part\n\n" + self.sentence)
        second_path = self.path.with_name("part-02.md")
        second_path.write_text(second, encoding="utf-8")
        self.path.write_text(first, encoding="utf-8")
        before = content_snapshot(self.root)
        self.assertFalse((self.root / "content/packages").exists())
        with self.assertRaisesRegex(ValueError, "Previous canonical package"):
            importer.convert(second_path, self.root)
        results = compile_editorial_batch(self.root)
        self.assertEqual([data["partNumber"] for _, data, _ in results], [1, 2])
        self.assertEqual(results[1][1]["source"]["start"], results[0][1]["source"]["end"] + 1)
        self.assertEqual(content_snapshot(self.root), before)
        self.assertFalse((self.root / "content/packages").exists())
        second_path.write_text(second.replace(
            "### End of the Previous Part\n\n" + self.sentence,
            "### End of the Previous Part\n\nwrong boundary"), encoding="utf-8")
        before = content_snapshot(self.root)
        with self.assertRaisesRegex(ValueError, "Previous boundary quote mismatch"):
            compile_editorial_batch(self.root)
        self.assertEqual(content_snapshot(self.root), before)

    def test_cli_dry_run_write_and_no_overwrite(self):
        self.path.write_text(self.value, encoding="utf-8")
        command = [sys.executable, str(ROOT / "tools/import_editorial_markdown.py"), str(self.path), "--repo-root", str(self.root)]
        result = subprocess.run(command, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        output = self.root / json.loads(result.stdout)["report"]["outputPath"]
        self.assertFalse(output.exists())
        result = subprocess.run(command + ["--write"], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        before = output.read_bytes()
        result = subprocess.run(command + ["--write"], capture_output=True, text=True)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(output.read_bytes(), before)

    def test_invalid_input_does_not_write(self):
        self.path.write_text(self.value.replace("Перевод.", "", 1))
        result = subprocess.run([sys.executable, str(ROOT / "tools/import_editorial_markdown.py"), str(self.path), "--repo-root", str(self.root), "--write"], capture_output=True, text=True)
        self.assertEqual(result.returncode, 1)
        self.assertFalse((self.root / "content/packages").exists())


class RepositoryEditorialTests(unittest.TestCase):
    def test_committed_editorial_files_compile_without_writes(self):
        before = content_snapshot(ROOT)
        try:
            results = compile_editorial_batch(ROOT)
            self.assertTrue(results, "Expected at least one real editorial sample")
            for relative, data, report in results:
                with self.subTest(path=relative):
                    raw = (ROOT / relative).read_bytes()
                    self.assertEqual(len(data["fragments"]), 22)
                    self.assertEqual(len(data["vocabulary"]), 10)
                    self.assertEqual(report["editorialSha256"], hashlib.sha256(raw).hexdigest())
                    originals = [f["original"] for f in data["fragments"]]
                    self.assertTrue(all(original in raw.decode("utf-8") for original in originals))
        finally:
            self.assertEqual(content_snapshot(ROOT), before)
