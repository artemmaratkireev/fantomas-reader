"""Normalize the Preview token once and export it only to subsequent job steps."""
import os
from pathlib import Path
import sys


def normalize_token(value):
    token = value.strip()
    if not token:
        raise ValueError("Missing VERCEL_TOKEN")
    if any(char.isspace() for char in token):
        raise ValueError("VERCEL_TOKEN contains internal whitespace")
    return token


def main():
    token = normalize_token(os.environ.get("VERCEL_TOKEN", ""))
    destination = Path(os.environ["GITHUB_ENV"])
    masked = token.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
    print("::add-mask::" + masked, file=sys.stderr, flush=True)
    with destination.open("a", encoding="utf-8") as stream:
        stream.write("VERCEL_TOKEN=" + token + "\n")
    print("Preview token normalized and exported; value not logged.")


if __name__ == "__main__":
    main()
