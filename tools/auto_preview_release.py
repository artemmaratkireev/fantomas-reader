"""Select only newly generated packages for the content branch Preview."""
import argparse
import copy
import json
import os
from pathlib import Path
import re
import subprocess

BRANCH = "feature/content-publication-pipeline"
RELEASE = "content/release.json"


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


def guard(expected, branch):
    if branch != BRANCH or not re.fullmatch(r"[0-9a-f]{40}", expected):
        raise ValueError("Unexpected branch or commit")
    if git("rev-parse", "HEAD") != expected:
        raise ValueError("Checkout differs from checked package commit")
    if git("ls-remote", "--exit-code", "origin", "refs/heads/" + branch).split()[0] != expected:
        raise ValueError("Branch advanced; refusing stale release")


def require_editorial_provenance(source, editorial):
    authored = git("log", "-1", "--format=%H", source, "--", editorial)
    if not re.fullmatch(r"[0-9a-f]{40}", authored):
        raise ValueError("Missing editorial source commit")
    if authored == source:
        return
    repairs = {
        ".github/workflows/prepare-editorial-packages.yml",
        "tools/auto_preview_release.py",
        "tests/test_editorial_preview_recovery.py",
    }
    changed = set(git("diff", "--name-only", authored, source).splitlines())
    if not changed or not changed <= repairs:
        raise ValueError("Editorial source is not followed exclusively by reviewed pipeline repairs")


def extend(manifest, candidates):
    result = copy.deepcopy(manifest)
    if set(result) != {"schemaVersion", "packages"} or type(result["schemaVersion"]) is not int or result["schemaVersion"] != 1:
        raise ValueError("Unexpected release schema")
    selected = {item["path"]: item["sha256"] for item in result["packages"]}
    if len(selected) != len(result["packages"]):
        raise ValueError("Duplicate selected package")
    seen = set()
    for path, digest in candidates:
        if not re.fullmatch(r"packages/[a-z0-9-]+/[a-z0-9-]+/part-[0-9]{2,}\.json", path) or not re.fullmatch(r"[0-9a-f]{64}", digest):
            raise ValueError("Invalid package path or digest")
        if path in seen:
            raise ValueError("Duplicate candidate")
        seen.add(path)
        if path in selected:
            if selected[path] != digest:
                raise ValueError("Refusing to replace an existing package pin")
        else:
            result["packages"].append(dict(path=path, sha256=digest))
    return result


def stage(expected, source, branch, plan):
    from content_packages import read_json, validate_package
    from content_selection import load_selection
    guard(expected, branch)
    if not re.fullmatch(r"[0-9a-f]{40}", source) or git("rev-parse", "HEAD^") != source:
        raise ValueError("Package commit must directly follow editorial source")
    if git("status", "--porcelain", "--untracked-files=all"):
        raise ValueError("Checkout must be clean")
    changes = git("diff", "--name-status", source, expected).splitlines()
    if not changes or any(not row.startswith("A\tcontent/packages/") for row in changes):
        raise ValueError("Expected only newly added canonical packages")
    root = Path("content").resolve(strict=True)
    load_selection(root)
    candidates = []
    for row in changes:
        path = row.split("\t", 1)[1]
        data = read_json(path)
        report = validate_package(data, root)
        canonical = "content/packages/" + data["bookId"] + "/" + data["chapterId"] + "/part-" + format(data["partNumber"], "02d") + ".json"
        if path != canonical:
            raise ValueError("Noncanonical generated package")
        editorial = path.replace("content/packages/", "content/editorial/", 1)[:-5] + ".md"
        require_editorial_provenance(source, editorial)
        candidates.append((path[len("content/"):], report["packageSha256"]))
    before = read_json(RELEASE)
    after = extend(before, sorted(candidates))
    if after == before:
        raise ValueError("No new release selection")
    raw = json.dumps(after, ensure_ascii=False, indent=2) + "\n"
    Path(RELEASE).write_text(raw, encoding="utf-8")
    try:
        load_selection(root)
    except Exception:
        git("restore", "--", RELEASE)
        raise
    plan.write_text(json.dumps(dict(expected=expected, source=source, content=raw)), encoding="utf-8")


def commit(expected, source, branch, plan):
    from content_selection import load_selection
    guard(expected, branch)
    recorded = json.loads(plan.read_text(encoding="utf-8"))
    if recorded != dict(expected=expected, source=source, content=Path(RELEASE).read_text(encoding="utf-8")):
        raise ValueError("Release changed after validation")
    if git("diff", "--cached", "--name-only"):
        raise ValueError("Unexpected staged changes")
    status = git("status", "--porcelain", "--untracked-files=all")
    if status != "M " + RELEASE:
        raise ValueError("Only release.json may change")
    load_selection(Path("content"))
    git("add", "--", RELEASE)
    git("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit", "-m", "Select generated editorial packages for Preview", "-m", "Editorial source commit: " + source + "\nPackage commit: " + expected)
    result = git("rev-parse", "HEAD")
    git("push", "origin", "HEAD:refs/heads/" + branch)
    with open(os.environ["GITHUB_OUTPUT"], "a") as stream:
        stream.write("sha=" + result + "\n")
    url = os.environ["GITHUB_SERVER_URL"] + "/" + os.environ["GITHUB_REPOSITORY"] + "/commit/" + result
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as stream:
        stream.write("## Automatic Preview release\n\n[Release commit](" + url + ")\n\nEditorial source: `" + source + "`\nPackage commit: `" + expected + "`\n\nProduction was not modified.\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["stage", "commit"])
    parser.add_argument("--expected", required=True)
    parser.add_argument("--source", required=True)
    parser.add_argument("--branch", required=True)
    parser.add_argument("--plan", type=Path, required=True)
    args = parser.parse_args()
    if args.plan.resolve().is_relative_to(Path.cwd().resolve()):
        raise ValueError("Plan must be outside repository")
    (stage if args.mode == "stage" else commit)(args.expected, args.source, args.branch, args.plan)


if __name__ == "__main__":
    main()
