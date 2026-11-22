import json
import os
from pathlib import Path
import re
import sys
import tempfile
import textwrap
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]


def preparation_script():
    workflow = (ROOT / ".github/workflows/prepare-editorial-packages.yml").read_text(encoding="utf-8")
    match = re.search(r"        run: \|\n(.*?)(?=      - |\Z)", workflow, re.S)
    if not match:
        raise AssertionError("Preparation run block not found")
    lines = textwrap.dedent(match[1]).splitlines()
    if lines[0] != "python3 - <<'PY'" or lines[-1] != "PY":
        raise AssertionError("Unexpected preparation script wrapper")
    return compile("\n".join(lines[1:-1]), "prepare-editorial-packages.yml", "exec")


class EditorialPreparationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        parent = Path(self.temp.name)
        self.root = parent / "repo"
        self.runner = parent / "runner"
        self.root.mkdir()
        self.runner.mkdir()
        self.markdown = self.root / "content/editorial/book/chapter/part-01.md"
        self.markdown.parent.mkdir(parents=True)
        self.markdown.write_text("Approved Markdown", encoding="utf-8")
        self.data = {"test": "A deterministic package"}
        self.report = {"outputPath": "content/packages/book/chapter/part-01.json", "packageSha256": "a" * 64, "editorialSha256": "b" * 64}
        self.module = types.ModuleType("import_editorial_markdown")
        self.module.convert = lambda path, root: (self.data, self.report)
        self.summary = self.runner / "summary.md"

    def run_script(self):
        environment = {"RUNNER_TEMP": str(self.runner), "GITHUB_SHA": "c" * 40, "GITHUB_STEP_SUMMARY": str(self.summary)}
        with patch.dict(os.environ, environment), patch.dict(sys.modules, {"import_editorial_markdown": self.module}), patch.object(Path, "cwd", return_value=self.root):
            exec(preparation_script(), {})

    def snapshot(self):
        return {p.relative_to(self.root).as_posix(): p.read_bytes() for p in self.root.rglob("*") if p.is_file()}

    def test_bundle_reports_provenance_and_unchanged_repository(self):
        before = self.snapshot()
        self.run_script()
        output = self.runner / "editorial-packages"
        package = output / self.report["outputPath"]
        self.assertEqual(json.loads(package.read_text()), self.data)
        self.assertEqual(json.loads(package.with_suffix(".validation.json").read_text()), self.report)
        manifest = json.loads((output / "manifest.json").read_text())
        self.assertEqual(manifest, {"commit": "c" * 40, "packages": [self.report]})
        self.assertEqual(self.snapshot(), before)
        self.assertIn("No repository files were changed", self.summary.read_text())

    def test_no_inputs_fail_without_bundle(self):
        self.markdown.unlink()
        with self.assertRaisesRegex(ValueError, "No editorial"):
            self.run_script()
        self.assertFalse((self.runner / "editorial-packages").exists())

    def test_second_input_failure_does_not_publish_partial_bundle(self):
        second = self.markdown.with_name("part-02.md")
        second.write_text("Invalid Markdown")
        before = self.snapshot()
        seen = []
        def convert(path, root):
            relative = path.relative_to(root)
            seen.append(relative)
            self.assertNotEqual(root, self.root)
            if relative == second.relative_to(self.root):
                cached = root / self.report["outputPath"]
                self.assertEqual(json.loads(cached.read_text()), self.data)
                raise ValueError("Invalid source")
            return self.data, self.report
        self.module.convert = convert
        with self.assertRaisesRegex(ValueError, "Invalid source"):
            self.run_script()
        self.assertEqual(seen, [self.markdown.relative_to(self.root), second.relative_to(self.root)])
        self.assertEqual(self.snapshot(), before)
        self.assertFalse((self.runner / "editorial-packages").exists())
        self.assertFalse(self.summary.exists())
        self.assertFalse(list(self.runner.glob("prepare-editorial-*")))

    def test_duplicate_output_paths_do_not_publish_partial_bundle(self):
        self.markdown.with_name("part-02.md").write_text("Another Markdown", encoding="utf-8")
        before = self.snapshot()
        with self.assertRaises(FileExistsError):
            self.run_script()
        self.assertEqual(self.snapshot(), before)
        self.assertFalse((self.runner / "editorial-packages").exists())
        self.assertFalse(self.summary.exists())
        self.assertFalse(list(self.runner.glob("prepare-editorial-*")))

    def test_existing_package_must_match_and_is_not_changed(self):
        committed = self.root / self.report["outputPath"]
        committed.parent.mkdir(parents=True)
        committed.write_text(json.dumps(self.data))
        before = committed.read_bytes()
        self.run_script()
        self.assertEqual(committed.read_bytes(), before)

    def test_existing_package_mismatch_fails_without_writes(self):
        committed = self.root / self.report["outputPath"]
        committed.parent.mkdir(parents=True)
        committed.write_text('{"different": true}')
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "differs from Markdown"):
            self.run_script()
        self.assertEqual(self.snapshot(), before)
        self.assertFalse((self.runner / "editorial-packages").exists())

    def test_unsafe_output_paths_are_rejected(self):
        for path in ["/tmp/escape.json", "content/packages/../escape.json", "app/escape.json"]:
            self.report["outputPath"] = path
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, "Unsafe package"):
                self.run_script()
        self.assertFalse((self.runner / "editorial-packages").exists())

    def test_runner_directory_inside_repository_is_rejected(self):
        self.runner = self.root
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "outside the repository"):
            self.run_script()
        self.assertEqual(self.snapshot(), before)

    def test_existing_bundle_is_not_overwritten(self):
        output = self.runner / "editorial-packages"
        output.mkdir()
        marker = output / "marker"
        marker.write_text("keep")
        with self.assertRaisesRegex(ValueError, "already exists"):
            self.run_script()
        self.assertEqual(marker.read_text(), "keep")
