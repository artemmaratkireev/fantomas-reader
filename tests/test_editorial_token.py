"""Token normalization regression tests; uses fake tokens only."""
from contextlib import redirect_stdout, redirect_stderr
import io
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import normalize_vercel_token as subject


class TokenTests(unittest.TestCase):
    def test_edge_whitespace_removed(self):
        self.assertEqual(subject.normalize_token(" \r\nexample-token\n\t"), "example-token")

    def test_valid_token_unchanged(self):
        self.assertEqual(subject.normalize_token("example-token"), "example-token")

    def test_empty_rejected(self):
        for value in ["", " \n\r\t"]:
            with self.subTest(value=value), self.assertRaises(ValueError):
                subject.normalize_token(value)

    def test_internal_whitespace_rejected_without_token_in_error(self):
        for value in ["example token", "example\ntoken", "example\ttoken"]:
            with self.subTest(value=value):
                with self.assertRaises(ValueError) as raised:
                    subject.normalize_token(value)
                self.assertNotIn(value, str(raised.exception))

    def test_export_and_mask_before_use(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "env"
            out, err = io.StringIO(), io.StringIO()
            with patch.dict(os.environ, {"VERCEL_TOKEN": " example-token\n", "GITHUB_ENV": str(path)}), redirect_stdout(out), redirect_stderr(err):
                subject.main()
            self.assertEqual(path.read_text(), "VERCEL_TOKEN=example-token\n")
            self.assertNotIn("example-token", out.getvalue())
            self.assertEqual(err.getvalue(), "::add-mask::example-token\n")


if __name__ == "__main__":
    unittest.main()
