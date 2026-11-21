"""Prevent invalid runner context and unsafe recovery of editorial publication."""
from pathlib import Path
import re
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import auto_preview_release as release


class PreviewRecoveryTests(unittest.TestCase):
    def test_no_runner_in_job_environment(self):
        workflow = (Path(__file__).resolve().parents[1] / ".github/workflows/prepare-editorial-packages.yml").read_text()
        self.assertIsNone(re.search(r"^      [A-Z_]+:.*\$\{\{\s*runner\.", workflow, re.MULTILINE))
        self.assertIn('export DEPLOYMENT_URL_FILE="$RUNNER_TEMP/vercel-preview-url.txt"', workflow)

    def test_authored_in_triggering_commit(self):
        with patch.object(release, "git", return_value="a" * 40):
            release.require_editorial_provenance("a" * 40, "content/editorial/book/chapter/part-10.md")

    def test_pipeline_repair_can_resume_unchanged_editorial(self):
        files = ".github/workflows/prepare-editorial-packages.yml\ntools/auto_preview_release.py\ntests/test_editorial_preview_recovery.py"
        with patch.object(release, "git", side_effect=["a" * 40, files]):
            release.require_editorial_provenance("b" * 40, "content/editorial/book/chapter/part-10.md")

    def test_unrelated_changes_cannot_resume(self):
        for path in ["content/release.json", "content/books/source.md", "app/src/main.ts", "content/editorial/book/chapter/part-11.md", ""]:
            with self.subTest(path=path), patch.object(release, "git", side_effect=["a" * 40, path]):
                with self.assertRaises(ValueError):
                    release.require_editorial_provenance("b" * 40, "content/editorial/book/chapter/part-10.md")

    def test_missing_editorial_commit(self):
        with patch.object(release, "git", return_value=""):
            with self.assertRaises(ValueError):
                release.require_editorial_provenance("a" * 40, "content/editorial/book/chapter/part-10.md")


if __name__ == "__main__":
    unittest.main()
