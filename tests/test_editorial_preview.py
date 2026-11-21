"""Regression tests for automatic Preview release selection."""
import copy
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import auto_preview_release as release


class PreviewReleaseTests(unittest.TestCase):
    def setUp(self):
        self.old = "packages/book/chapter/part-09.json"
        self.new = "packages/book/chapter/part-10.json"
        self.manifest = dict(schemaVersion=1, packages=[dict(path=self.old, sha256="a" * 64)])

    def test_preserves_selection_without_mutating_input(self):
        before = copy.deepcopy(self.manifest)
        result = release.extend(self.manifest, [(self.new, "b" * 64)])
        self.assertEqual(self.manifest, before)
        self.assertEqual(result["packages"], before["packages"] + [dict(path=self.new, sha256="b" * 64)])

    def test_idempotent_existing_pin(self):
        self.assertEqual(release.extend(self.manifest, [(self.old, "a" * 64)]), self.manifest)

    def test_cannot_replace_pin(self):
        with self.assertRaises(ValueError):
            release.extend(self.manifest, [(self.old, "b" * 64)])

    def test_bad_candidates(self):
        for path, digest in [("../release.json", "b" * 64), (self.new, "bad"), ("packages/book/chapter/part-10.validation.json", "b" * 64)]:
            with self.subTest(path=path, digest=digest), self.assertRaises(ValueError):
                release.extend(self.manifest, [(path, digest)])

    def test_duplicate_candidate(self):
        with self.assertRaises(ValueError):
            release.extend(self.manifest, [(self.new, "b" * 64)] * 2)

    def test_duplicate_existing_selection(self):
        self.manifest["packages"] *= 2
        with self.assertRaises(ValueError):
            release.extend(self.manifest, [])

    def test_unknown_schema(self):
        for version in [2, True]:
            with self.subTest(version=version), self.assertRaises(ValueError):
                release.extend(dict(schemaVersion=version, packages=[]), [])

    def test_rejects_other_branches_before_git(self):
        with patch.object(release, "git") as git:
            for branch in ["main", "production", "other"]:
                with self.subTest(branch=branch), self.assertRaises(ValueError):
                    release.guard("a" * 40, branch)
            git.assert_not_called()

    def test_rejects_stale_branch(self):
        with patch.object(release, "git", side_effect=["a" * 40, "b" * 40 + " refs/heads/" + release.BRANCH]):
            with self.assertRaisesRegex(ValueError, "Branch advanced"):
                release.guard("a" * 40, release.BRANCH)

    def test_rejects_wrong_checkout(self):
        with patch.object(release, "git", return_value="b" * 40):
            with self.assertRaisesRegex(ValueError, "Checkout differs"):
                release.guard("a" * 40, release.BRANCH)

    def test_checked_branch(self):
        with patch.object(release, "git", side_effect=["a" * 40, "a" * 40 + " refs/heads/" + release.BRANCH]):
            release.guard("a" * 40, release.BRANCH)


if __name__ == "__main__":
    unittest.main()
