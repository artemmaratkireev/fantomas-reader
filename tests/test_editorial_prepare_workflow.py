"""Exercise the preparation workflow's actual Python heredoc with real imports."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import textwrap
import unittest

from test_editorial_markdown import content_snapshot, fixture, importer

ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = ROOT / ".github/workflows/prepare-editorial-packages.yml"


def preparation_script():
    value = WORKFLOW.read_text(encoding="utf-8")
    step = value.split("      - name: Prepare validated packages without changing the repository\n", 1)[1]
    body = step.split("          python3 - <<'PY'\n", 1)[1].split("\n          PY", 1)[0]
    return textwrap.dedent(body)


class EditorialPrepareWorkflowTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.base = Path(temporary.name)
        self.root = self.base / "repository"
        self.runner = self.base / "runner"
        self.runner.mkdir()
        self.editorial = self.root / "content/editorial/test-book/test-book-ch001"
        self.editorial.mkdir(parents=True)
        self.source = self.root / "content/books/test-book/chapter.md"
        self.source.parent.mkdir(parents=True)
        self.value, self.sentence = fixture()
        self.make_batch(2)
        (self.root / "content/release.json").write_text('{"unchanged": true}\n', encoding="utf-8")

    def make_batch(self, count):
        self.source.write_text("# Test\n\n" + " ".join([self.sentence] * (22 * count)), encoding="utf-8")
        for number in range(1, count + 1):
            value = self.value.replace("- Part: 1\n", "- Part: " + str(number) + "\n", 1)
            if number > 1:
                value = value.replace("### End of the Previous Part\n\nStart of chapter",
                                      "### End of the Previous Part\n\n" + self.sentence, 1)
            if number < count:
                value = value.replace("### Start of the Next Part\n\nEnd of chapter",
                                      "### Start of the Next Part\n\n" + self.sentence, 1)
            (self.editorial / ("part-" + str(number).zfill(2) + ".md")).write_text(value, encoding="utf-8")

    def run_preparation(self):
        before = content_snapshot(self.root)
        env = dict(os.environ, PYTHONPATH=str(ROOT / "tools"), PYTHONDONTWRITEBYTECODE="1",
                   RUNNER_TEMP=str(self.runner), GITHUB_SHA="a" * 40,
                   GITHUB_STEP_SUMMARY=str(self.runner / "summary.md"))
        result = subprocess.run([sys.executable, "-c", preparation_script()], cwd=self.root,
                                env=env, capture_output=True, text=True, timeout=30)
        self.assertEqual(content_snapshot(self.root), before)
        return result

    def commit_first_package(self):
        data, report = importer.convert(self.editorial / "part-01.md", self.root)
        package = self.root / report["outputPath"]
        package.parent.mkdir(parents=True, exist_ok=True)
        package.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        return package, data

    def assert_success(self, result):
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(json.loads(result.stdout)["prepared"], 2)
        output = self.runner / "editorial-packages"
        manifest = json.loads((output / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["commit"], "a" * 40)
        self.assertEqual([r["partNumber"] for r in manifest["packages"]], [1, 2])
        packages = []
        for report in manifest["packages"]:
            package = output / report["outputPath"]
            packages.append(json.loads(package.read_text(encoding="utf-8")))
            self.assertEqual(json.loads(package.with_suffix(".validation.json").read_text(encoding="utf-8")), report)
            markdown = self.root / report["editorialPath"]
            self.assertEqual(report["editorialSha256"], hashlib.sha256(markdown.read_bytes()).hexdigest())
        self.assertEqual(packages[1]["source"]["start"], packages[0]["source"]["end"] + 1)
        self.assertIn("Validated packages: 2", (self.runner / "summary.md").read_text(encoding="utf-8"))
        self.assertEqual(sorted(p.name for p in self.runner.iterdir()), ["editorial-packages", "summary.md"])

    def assert_failure(self, result, message):
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(message, result.stderr)
        self.assertFalse((self.runner / "editorial-packages").exists())
        self.assertFalse((self.runner / "summary.md").exists())
        self.assertFalse(list(self.runner.glob("prepare-editorial-*")))

    def test_two_unpublished_parts_without_repository_writes(self):
        self.assertFalse((self.root / "content/packages").exists())
        self.assert_success(self.run_preparation())
        self.assertFalse((self.root / "content/packages").exists())

    def test_existing_equal_package_and_new_successor(self):
        self.commit_first_package()
        self.assert_success(self.run_preparation())

    def test_wrong_boundary_fails_without_publishing_partial_artifact(self):
        path = self.editorial / "part-02.md"
        value = path.read_text(encoding="utf-8").replace(
            "### End of the Previous Part\n\n" + self.sentence,
            "### End of the Previous Part\n\nwrong boundary", 1)
        path.write_text(value, encoding="utf-8")
        self.assert_failure(self.run_preparation(), "Previous boundary quote mismatch")

    def test_committed_package_mismatch_still_fails(self):
        package, data = self.commit_first_package()
        data["fragments"][0]["translation"] = "Different committed translation."
        package.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        self.assert_failure(self.run_preparation(), "Committed package differs from Markdown")

    def test_missing_middle_part_is_not_silently_skipped(self):
        self.make_batch(3)
        (self.editorial / "part-02.md").unlink()
        self.assert_failure(self.run_preparation(), "Previous canonical package required for continuity")

    def test_artifact_directory_inside_repository_still_rejected(self):
        self.runner = self.root / "runner"
        self.runner.mkdir()
        self.assert_failure(self.run_preparation(), "Artifact directory must be outside the repository")


if __name__ == "__main__":
    unittest.main()
