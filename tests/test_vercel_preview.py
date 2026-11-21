import copy
import importlib.util
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("preview_test", ROOT / "tools/vercel_preview.py")
preview = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preview)


class VercelPreviewTests(unittest.TestCase):
    def setUp(self):
        self.repository = "owner/repo"
        self.event = {"action": "synchronize", "before": "a" * 40, "pull_request": {"head": {"ref": preview.BRANCH, "sha": "b" * 40, "repo": {"full_name": self.repository}}, "base": {"sha": "c" * 40}}}

    def gate(self, changed):
        with patch.object(preview.subprocess, "check_output", return_value=changed.encode()):
            return preview.required("pull_request", self.event, self.repository, "refs/pull/4/merge")

    def test_release_and_pipeline_changes_deploy(self):
        for path in preview.TRIGGERS:
            with self.subTest(path=path):
                self.assertTrue(self.gate(path + "\0"))

    def test_docs_and_unselected_packages_do_not_deploy(self):
        self.assertFalse(self.gate("docs/guidelines/test.md\0"))
        self.assertFalse(self.gate("content/packages/book/chapter/part-08.json\0"))
        self.assertFalse(self.gate("content/editorial/book/chapter/part-08.md\0"))

    def test_forks_other_branches_and_main_are_rejected(self):
        for field, value in [("ref", "main"), ("repo", {"full_name": "fork/repo"})]:
            event = copy.deepcopy(self.event)
            event["pull_request"]["head"][field] = value
            with patch.object(preview.subprocess, "check_output") as command:
                self.assertFalse(preview.required("pull_request", event, self.repository, "refs/pull/4/merge"))
                command.assert_not_called()
        self.assertFalse(preview.required("push", self.event, self.repository, "refs/heads/main"))

    def test_manual_preview_is_limited_to_pipeline_branch(self):
        self.assertTrue(preview.required("workflow_dispatch", {}, self.repository, "refs/heads/" + preview.BRANCH))
        self.assertFalse(preview.required("workflow_dispatch", {}, self.repository, "refs/heads/main"))

    def test_opened_pr_uses_merge_base(self):
        self.event["action"] = "opened"
        with patch.object(preview, "git", return_value="c" * 40) as git, patch.object(preview.subprocess, "check_output", return_value=b"content/release.json\0"):
            self.assertTrue(preview.required("pull_request", self.event, self.repository, "refs/pull/4/merge"))
            git.assert_called_once_with("merge-base", "c" * 40, "b" * 40)

    def test_invalid_sha_and_diff_failure_do_not_silently_skip(self):
        self.event["before"] = "not-a-sha"
        with self.assertRaisesRegex(ValueError, "SHA"):
            self.gate("content/release.json")
        self.event["before"] = "a" * 40
        with patch.object(preview.subprocess, "check_output", side_effect=RuntimeError("git failed")), self.assertRaises(RuntimeError):
            preview.required("pull_request", self.event, self.repository, "refs/pull/4/merge")

    def environment(self):
        return {"VERCEL_TOKEN": "test-secret", "VERCEL_ORG_ID": preview.ORG, "VERCEL_PROJECT_ID": preview.PROJECT}

    def test_missing_token_is_reported_without_request(self):
        with patch.object(preview, "urlopen") as request, self.assertRaisesRegex(ValueError, "Missing.*VERCEL_TOKEN"):
            preview.preflight({})
        request.assert_not_called()

    def test_target_and_remote_configuration_are_checked(self):
        environment = self.environment()
        environment["VERCEL_PROJECT_ID"] = "other"
        with self.assertRaisesRegex(ValueError, "target"):
            preview.credentials(environment)
        response = lambda value: io.StringIO(json.dumps(value))
        with patch.object(preview, "urlopen", return_value=response({"id": preview.PROJECT, "rootDirectory": "app"})):
            self.assertTrue(preview.preflight(self.environment())["authorized"])
        with patch.object(preview, "urlopen", return_value=response({"id": preview.PROJECT, "rootDirectory": "."})), self.assertRaisesRegex(ValueError, "Root Directory"):
            preview.preflight(self.environment())

    def test_authorization_error_does_not_log_token(self):
        error = HTTPError("https://api.vercel.com", 403, "test-secret", None, None)
        with patch.object(preview, "urlopen", side_effect=error), self.assertRaises(ValueError) as caught:
            preview.preflight(self.environment())
        self.assertIn("403", str(caught.exception))
        self.assertNotIn("test-secret", str(caught.exception))

    def test_deployment_url_is_validated(self):
        self.assertEqual(preview.deployment_url("https://reader-abc.vercel.app\n"), "https://reader-abc.vercel.app")
        for value in ["http://reader.vercel.app", "https://evil.test", "https://vercel.app.evil.test", "https://user:secret@reader.vercel.app", "https://reader.vercel.app?token=secret", "https://reader.vercel.app\nurl=evil"]:
            with self.subTest(value=value), self.assertRaises(ValueError):
                preview.deployment_url(value)
