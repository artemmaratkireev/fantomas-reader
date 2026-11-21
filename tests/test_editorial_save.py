import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]


class EditorialSaveTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        parent = Path(self.temp.name)
        self.root, self.bundle, self.remote = parent / "repo", parent / "bundle", parent / "remote.git"
        self.root.mkdir()
        self.bundle.mkdir()
        self.run_git(parent, "init", "--bare", str(self.remote))
        self.run_git(self.root, "init")
        self.run_git(self.root, "config", "user.name", "Test")
        self.run_git(self.root, "config", "user.email", "test@example.invalid")
        (self.root / "source.md").write_text("Approved language")
        self.run_git(self.root, "add", ".")
        self.run_git(self.root, "commit", "-m", "baseline")
        self.run_git(self.root, "branch", "-M", "feature/content-publication-pipeline")
        self.run_git(self.root, "remote", "add", "origin", str(self.remote))
        self.run_git(self.root, "push", "-u", "origin", "HEAD")
        self.sha = self.run_git(self.root, "rev-parse", "HEAD")
        self.data = {"schemaVersion": 1}
        self.relative = "content/packages/book/chapter/part-07.json"
        self.report = {"editorialPath": "source.md", "outputPath": self.relative, "editorialSha256": hashlib.sha256((self.root / "source.md").read_bytes()).hexdigest()}
        self.artifact = self.bundle / self.relative
        self.artifact.parent.mkdir(parents=True)
        self.artifact.write_text(json.dumps(self.data))
        self.manifest()
        module = types.ModuleType("import_editorial_markdown")
        module.convert = lambda md, root: (self.data, dict(self.report))
        spec = importlib.util.spec_from_file_location("save_editorial_test", ROOT / "tools/save_editorial_packages.py")
        self.saver = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, {"import_editorial_markdown": module}):
            spec.loader.exec_module(self.saver)

    def run_git(self, root, *args):
        return subprocess.check_output(["git", "-C", str(root), *args], stderr=subprocess.DEVNULL, text=True).strip()

    def manifest(self, sha=None):
        (self.bundle / "manifest.json").write_text(json.dumps({"commit": sha or self.sha, "packages": [self.report]}))

    def stage(self):
        return self.saver.stage(self.root, self.bundle, self.sha)

    def commit(self, branch="feature/content-publication-pipeline"):
        return self.saver.commit(self.root, self.bundle, self.sha, branch)

    def test_separate_commit_contains_only_package_and_pushes(self):
        self.assertEqual(self.stage(), [self.relative])
        sha = self.commit()
        self.assertNotEqual(sha, self.sha)
        self.assertEqual(self.run_git(self.root, "diff-tree", "--no-commit-id", "--name-only", "-r", sha), self.relative)
        self.assertEqual(self.run_git(self.root, "ls-remote", "origin", "refs/heads/feature/content-publication-pipeline").split()[0], sha)

    def test_provenance_and_artifact_tampering(self):
        self.manifest("0" * 40)
        with self.assertRaisesRegex(ValueError, "provenance"):
            self.stage()
        self.manifest()
        self.artifact.write_text('{}')
        with self.assertRaisesRegex(ValueError, "Artifact data"):
            self.stage()
        self.assertFalse((self.root / self.relative).exists())

    def test_unrelated_changes_and_modified_package_prevent_commit(self):
        self.stage()
        (self.root / "release.json").write_text('{}')
        with self.assertRaisesRegex(ValueError, "Unexpected repository"):
            self.commit()
        (self.root / "release.json").unlink()
        (self.root / self.relative).write_text('{}')
        with self.assertRaisesRegex(ValueError, "changed after validation"):
            self.commit()
        self.assertEqual(self.run_git(self.root, "rev-parse", "HEAD"), self.sha)

    def test_main_branch_and_unsafe_paths_rejected(self):
        with self.assertRaisesRegex(ValueError, "restricted"):
            self.commit("main")
        self.report["outputPath"] = "../escape.json"
        self.manifest()
        with self.assertRaisesRegex(ValueError, "Unsafe"):
            self.stage()

    def test_remote_branch_advance_prevents_push(self):
        self.stage()
        self.run_git(self.root, "commit", "--allow-empty", "-m", "concurrent")
        self.run_git(self.root, "push", "origin", "HEAD")
        self.run_git(self.root, "reset", "--soft", self.sha)
        with self.assertRaisesRegex(ValueError, "Branch advanced"):
            self.commit()

    def test_existing_equal_package_is_noop(self):
        target = self.root / self.relative
        target.parent.mkdir(parents=True)
        target.write_bytes(self.artifact.read_bytes())
        self.run_git(self.root, "add", ".")
        self.run_git(self.root, "commit", "-m", "existing package")
        self.sha = self.run_git(self.root, "rev-parse", "HEAD")
        self.manifest()
        self.assertEqual(self.stage(), [])
        self.assertEqual(self.commit(), self.sha)

    def test_existing_package_is_not_overwritten(self):
        target = self.root / self.relative
        target.parent.mkdir(parents=True)
        target.write_text('{}')
        self.run_git(self.root, "add", ".")
        self.run_git(self.root, "commit", "-m", "different package")
        self.sha = self.run_git(self.root, "rev-parse", "HEAD")
        self.manifest()
        with self.assertRaisesRegex(ValueError, "refusing overwrite"):
            self.stage()
        self.assertEqual(target.read_text(), '{}')
