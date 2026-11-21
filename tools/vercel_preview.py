"""Gate Preview publication and validate Vercel configuration without logging secrets."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ORG = "team_JErzOD6N8HvickbC9sA9ltCR"
PROJECT = "prj_rXxcJJoUXmTP2MeIPcOjb2dwcbDE"
BRANCH = "feature/content-publication-pipeline"
TRIGGERS = {"content/release.json", ".github/workflows/verify.yml", "tools/vercel_preview.py", "tests/test_vercel_preview.py"}


def sha(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9a-f]{40}", value):
        raise ValueError("Invalid commit SHA")
    return value


def git(*args):
    return subprocess.check_output(["git", *args]).decode("utf-8").strip()


def trusted(event_name, event, repository, ref):
    if event_name == "workflow_dispatch":
        return ref == "refs/heads/" + BRANCH
    pr = event.get("pull_request", {})
    head = pr.get("head", {})
    return event_name == "pull_request" and head.get("ref") == BRANCH and head.get("repo", {}).get("full_name") == repository


def required(event_name, event, repository, ref):
    if not trusted(event_name, event, repository, ref):
        return False
    if event_name == "workflow_dispatch":
        return True
    pr = event["pull_request"]
    head = sha(pr["head"]["sha"])
    before = event.get("before") if event.get("action") == "synchronize" else None
    if before and before != "0" * 40:
        before = sha(before)
    else:
        before = sha(git("merge-base", sha(pr["base"]["sha"]), head))
    changed = subprocess.check_output(["git", "diff", "--name-only", "-z", before, head]).decode("utf-8").split("\0")
    return bool(TRIGGERS.intersection(changed))


def credentials(environment):
    token = environment.get("VERCEL_TOKEN", "").strip()
    if not token:
        raise ValueError("Missing GitHub Actions secret VERCEL_TOKEN. Configure it securely in repository settings; do not paste it into chat or logs.")
    if environment.get("VERCEL_ORG_ID") != ORG or environment.get("VERCEL_PROJECT_ID") != PROJECT:
        raise ValueError("Unexpected Vercel deployment target")
    return token


def preflight(environment):
    token = credentials(environment)
    request = Request("https://api.vercel.com/v9/projects/" + PROJECT + "?teamId=" + ORG, headers={"Authorization": "Bearer " + token})
    try:
        with urlopen(request, timeout=30) as response:
            project = json.load(response)
    except Exception as error:
        raise ValueError("Vercel authorization/project lookup failed; HTTP status: " + str(getattr(error, "code", "unavailable"))) from None
    if project.get("id") != PROJECT or project.get("rootDirectory") != "app":
        raise ValueError("Vercel project or Root Directory differs from the reviewed target")
    return {"projectId": PROJECT, "rootDirectory": "app", "authorized": True}


def deployment_url(value):
    value = value.strip()
    parsed = urlsplit(value)
    if parsed.scheme != "https" or not parsed.hostname or not parsed.hostname.endswith(".vercel.app") or parsed.username or parsed.password or parsed.port or parsed.query or parsed.fragment or parsed.path not in ("", "/"):
        raise ValueError("Unexpected Vercel deployment URL")
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["gate", "preflight", "url"])
    args = parser.parse_args()
    if args.mode == "gate":
        event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
        result = required(os.environ["GITHUB_EVENT_NAME"], event, os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_REF"])
        with open(os.environ["GITHUB_OUTPUT"], "a") as stream:
            stream.write("required=" + str(result).lower() + "\n")
        print(json.dumps({"previewRequired": result}))
    elif args.mode == "preflight":
        expected = sha(os.environ["DEPLOY_SHA"])
        if git("rev-parse", "HEAD") != expected or git("ls-remote", "--exit-code", "origin", "refs/heads/" + BRANCH).split()[0] != expected:
            raise ValueError("Branch changed after verification; refusing stale deployment")
        print(json.dumps(preflight(os.environ)))
    else:
        url = deployment_url(Path(os.environ["DEPLOYMENT_URL_FILE"]).read_text())
        with open(os.environ["GITHUB_OUTPUT"], "a") as stream:
            stream.write("url=" + url + "\n")
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as stream:
            stream.write("## Vercel Preview\n\nCommit: `" + sha(os.environ["DEPLOY_SHA"]) + "`\n\n[Open Preview](" + url + ")\n\nProduction was not modified.\n")
        print(url)


if __name__ == "__main__":
    main()
