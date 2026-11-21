"""Pre-merge CI safety contracts; no network, deployment or secrets."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class PremergeWorkflowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.workflow = (ROOT / ".github/workflows/verify.yml").read_text(encoding="utf-8")

    def test_no_job_environment_runner_context(self):
        self.assertIsNone(re.search(r"^      [A-Z_]+:.*\$\{\{\s*runner\.", self.workflow, re.MULTILINE))

    def test_verification_never_writes_or_deploys_production(self):
        for forbidden in ["contents: write", "git push", "git commit", "--prod", "pull_request_target"]:
            with self.subTest(forbidden=forbidden):
                self.assertNotIn(forbidden, self.workflow)

    def test_legacy_integrity_and_selected_release_are_both_checked(self):
        for command in ["python3 tools/validate_library.py", "python3 tools/build_library_sqlite.py", "git diff --exit-code -- app/public/library.sqlite", "python3 tools/content_selection.py", "python3 tools/compile_content.py"]:
            with self.subTest(command=command):
                self.assertGreaterEqual(self.workflow.count(command), 2)

    def test_merge_candidate_checks_synthetic_merge_without_secrets(self):
        block = self.workflow.split("  merge-candidate:\n", 1)[1].split("  vercel-preview:\n", 1)[0]
        self.assertIn("if: github.event_name == 'pull_request'", block)
        self.assertIn("ref: ${{ github.sha }}", block)
        self.assertIn("persist-credentials: false", block)
        self.assertNotIn("secrets.", block)
        self.assertNotIn("vercel deploy", block)
        for command in ["python3 -m unittest", "npm ci", "npm run lint", "npm run test:e2e"]:
            self.assertIn(command, block)

    def test_preview_normalizes_token_and_rechecks_before_deploy(self):
        block = self.workflow.split("  vercel-preview:\n", 1)[1]
        self.assertEqual(block.count("${{ secrets.VERCEL_TOKEN }}"), 1)
        self.assertIn("python3 tools/normalize_vercel_token.py", block)
        self.assertEqual(block.count("python3 tools/vercel_preview.py preflight"), 2)
        self.assertIn('export DEPLOYMENT_URL_FILE="$RUNNER_TEMP/vercel-preview-url.txt"', block)


if __name__ == "__main__":
    unittest.main()
