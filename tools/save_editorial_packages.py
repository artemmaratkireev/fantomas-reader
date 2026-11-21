"""Stage generated packages, then commit them after workflow checks pass."""
import argparse
import json
from pathlib import Path, PurePosixPath
import subprocess

from import_editorial_markdown import convert

BRANCH = "feature/content-publication-pipeline"


def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args], text=True).strip()


def load_bundle(root, bundle, expected):
    root, bundle = Path(root).resolve(strict=True), Path(bundle).resolve(strict=True)
    if bundle.is_relative_to(root):
        raise ValueError("Bundle must be outside repository")
    if git(root, "rev-parse", "HEAD") != expected:
        raise ValueError("Checkout differs from triggering commit")
    manifest = json.loads((bundle / "manifest.json").read_text(encoding="utf-8"))
    if manifest["commit"] != expected or not manifest["packages"]:
        raise ValueError("Artifact provenance mismatch")
    files = {}
    for report in manifest["packages"]:
        md = PurePosixPath(report["editorialPath"])
        relative = PurePosixPath(report["outputPath"])
        if any(p.is_absolute() or ".." in p.parts for p in (md, relative)):
            raise ValueError("Unsafe artifact path")
        data, fresh = convert(root / str(md), root)
        if fresh != report or not str(relative).startswith("content/packages/") or relative.suffix != ".json":
            raise ValueError("Report differs from regenerated package")
        artifact = (bundle / str(relative)).resolve(strict=True)
        destination = (root / str(relative)).resolve()
        if not artifact.is_relative_to(bundle) or not destination.is_relative_to(root):
            raise ValueError("Package escapes allowed directory")
        raw = artifact.read_bytes()
        if json.loads(raw.decode("utf-8")) != data or str(relative) in files:
            raise ValueError("Artifact data mismatch or duplicate destination")
        files[str(relative)] = raw
    return root, bundle, files


def stage(root, bundle, expected):
    root, bundle, files = load_bundle(root, bundle, expected)
    if git(root, "status", "--porcelain", "--untracked-files=all"):
        raise ValueError("Checkout must be clean before staging")
    pending = []
    for relative, raw in files.items():
        destination = root / relative
        if destination.exists():
            if json.loads(destination.read_text(encoding="utf-8")) != json.loads(raw):
                raise ValueError("Existing package differs; refusing overwrite")
        else:
            pending.append(relative)
    for relative in pending:
        destination = root / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        with destination.open("xb") as stream:
            stream.write(files[relative])
    (bundle / "commit-plan.json").write_text(json.dumps(pending), encoding="utf-8")
    return pending


def commit(root, bundle, expected, branch):
    if branch != BRANCH:
        raise ValueError("Automatic commits are restricted to the content pipeline branch")
    root, bundle, files = load_bundle(root, bundle, expected)
    pending = json.loads((bundle / "commit-plan.json").read_text(encoding="utf-8"))
    if not isinstance(pending, list) or len(set(pending)) != len(pending) or any(p not in files for p in pending):
        raise ValueError("Invalid commit plan")
    status = subprocess.check_output(["git", "-C", str(root), "status", "--porcelain=v1", "--untracked-files=all", "-z"]).decode("utf-8")
    entries = [entry for entry in status.split("\0") if entry]
    if any(entry[:3] != "?? " for entry in entries) or {entry[3:] for entry in entries} != set(pending):
        raise ValueError("Unexpected repository changes after checks")
    for relative in pending:
        if (root / relative).read_bytes() != files[relative]:
            raise ValueError("Generated package changed after validation")
    if not pending:
        return expected
    remote = git(root, "ls-remote", "--exit-code", "origin", "refs/heads/" + branch).split()[0]
    if remote != expected:
        raise ValueError("Branch advanced; refusing stale commit")
    git(root, "add", "--", *pending)
    staged = set(git(root, "diff", "--cached", "--name-only").splitlines())
    if staged != set(pending):
        raise ValueError("Staged files differ from approved package paths")
    git(root, "-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit", "-m", "Generate validated editorial content packages", "-m", "Editorial source commit: " + expected)
    sha = git(root, "rev-parse", "HEAD")
    git(root, "push", "origin", "HEAD:refs/heads/" + branch)
    return sha


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["stage", "commit"])
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--repo-root", type=Path, default=Path.cwd())
    parser.add_argument("--expected", required=True)
    parser.add_argument("--branch", default=BRANCH)
    args = parser.parse_args()
    if args.mode == "stage":
        print(json.dumps(dict(paths=stage(args.repo_root, args.bundle, args.expected))))
    else:
        print(json.dumps(dict(commit=commit(args.repo_root, args.bundle, args.expected, args.branch))))


if __name__ == "__main__":
    main()
