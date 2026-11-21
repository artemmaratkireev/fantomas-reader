"""Safety contracts for main-only Markdown publication (no network)."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("main_editorial_test_module", ROOT / "tools/publish_main_editorial.py")
publisher = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(publisher)
SHA = "a" * 40
MD = "content/editorial/book/chapter/part-11.md"
PACKAGE = "content/packages/book/chapter/part-11.json"


class MainEditorialTests(unittest.TestCase):
    def test_only_added_editorial_files_are_eligible(self):
        self.assertEqual(publisher.editorial_inputs("A\t" + MD), [MD])
        for changes in ["", "M\t" + MD, "D\t" + MD, "A\t" + MD + "\nM\tapp/src/App.tsx", "A\tcontent/editorial/../chapter/part-11.md", "A\tcontent/release.json", "A\t" + PACKAGE]:
            with self.subTest(changes=changes):
                self.assertEqual(publisher.editorial_inputs(changes), [])

    def test_guard_requires_immutable_current_main(self):
        with patch.object(publisher, "git", side_effect=[SHA, SHA + " refs/heads/main"]):
            publisher.guard(SHA)
        for values in [["b" * 40], [SHA, "b" * 40 + " refs/heads/main"]]:
            with patch.object(publisher, "git", side_effect=values):
                with self.assertRaises(ValueError):
                    publisher.guard(SHA)
        with self.assertRaises(ValueError):
            publisher.guard("main")

    def check_plan(self, mutate=False, extra=False, staged=False, bad_source=False):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            files = {PACKAGE: "package", "content/release.json": "release"}
            for path, raw in files.items():
                (root / path).parent.mkdir(parents=True, exist_ok=True)
                (root / path).write_text(raw, encoding="utf-8")
            hashes = {path: hashlib.sha256(raw.encode()).hexdigest() for path, raw in files.items()}
            plan = root / "plan.json"
            plan.write_text(json.dumps(dict(source="b" * 40 if bad_source else SHA, files=hashes)))
            if mutate:
                (root / PACKAGE).write_text("tampered")
            status = ("A  " if staged else "?? ") + PACKAGE + "\0 M content/release.json\0"
            if extra:
                status += "?? unexpected.txt\0"
            def read_bytes(path):
                return original_read(root / path)
            original_read = Path.read_bytes
            original_read_text = Path.read_text
            def read_text(path, *args, **kwargs):
                return original_read_text(path if path.is_absolute() else root / path, *args, **kwargs)
            with patch.object(Path, "read_bytes", read_bytes), patch.object(Path, "read_text", read_text), patch.object(publisher.subprocess, "check_output", return_value=status.encode()):
                return publisher.checked_files(SHA, plan)

    def test_exact_checked_files_accepted(self):
        self.assertEqual(set(self.check_plan()), {PACKAGE, "content/release.json"})

    def test_modified_output_rejected(self):
        with self.assertRaises(ValueError):
            self.check_plan(mutate=True)

    def test_unexpected_and_staged_files_rejected(self):
        for options in [dict(extra=True), dict(staged=True), dict(bad_source=True)]:
            with self.subTest(options=options), self.assertRaises(ValueError):
                self.check_plan(**options)

    def test_checks_precede_commit_and_no_explicit_deploy(self):
        workflow = (ROOT / ".github/workflows/publish-main-editorial.yml").read_text()
        position = workflow.index("publish_main_editorial.py commit")
        for command in ["validate_library.py", "git diff --exit-code -- app/public/library.sqlite", "content_selection.py", "compile_content.py", "python3 -m unittest", "npm run lint", "npm run test:e2e", "npm run build"]:
            self.assertLess(workflow.index(command), position)
        self.assertIn("cancel-in-progress: false", workflow)
        self.assertIn("if: github.ref == 'refs/heads/main'", workflow)
        for forbidden in ["vercel deploy", "--force", "pull_request_target", "secrets."]:
            self.assertNotIn(forbidden, workflow)

    def test_commit_requires_revalidated_selection_and_nonforce_push(self):
        source = (ROOT / "tools/publish_main_editorial.py").read_text()
        block = source.split("def commit(expected, plan):", 1)[1].split("def main():", 1)[0]
        self.assertLess(block.index("checked_files("), block.index('git("add"'))
        self.assertLess(block.index("load_selection("), block.index('git("add"'))
        self.assertIn('git("push", "origin", "HEAD:refs/heads/main")', block)
        self.assertNotIn("--force", block)


if __name__ == "__main__":
    unittest.main()
