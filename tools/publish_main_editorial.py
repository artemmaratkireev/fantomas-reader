"""Prepare a main-only editorial release; publish its exact checked files."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


def guard(expected):
    if not re.fullmatch(r"[0-9a-f]{40}", expected):
        raise ValueError("Expected immutable source SHA")
    if git("rev-parse", "HEAD") != expected:
        raise ValueError("Checkout changed")
    remote = git("ls-remote", "--exit-code", "origin", "refs/heads/main").split()[0]
    if remote != expected:
        raise ValueError("main advanced; refusing stale publication")


def editorial_inputs(changes):
    rows = changes.splitlines()
    if not rows:
        return []
    pattern = r"[AM]\t(content/editorial/[a-z0-9-]+/[a-z0-9-]+/part-[0-9]{2,}\.md)"
    matches = [re.fullmatch(pattern, row) for row in rows]
    if not all(matches):
        return []
    return sorted(match[1] for match in matches)


def stage(expected, plan):
    from import_editorial_markdown import convert
    from content_packages import read_json
    from content_selection import load_selection
    guard(expected)
    if git("status", "--porcelain", "--untracked-files=all"):
        raise ValueError("Checkout must be clean")
    inputs = editorial_inputs(git("diff", "--name-status", "--no-renames", expected + "^", expected))
    if not inputs:
        return False
    root = Path.cwd().resolve()
    content = root / "content"
    load_selection(content)
    manifest = read_json(content / "release.json")
    files = {}
    for markdown in inputs:
        data, report = convert(root / markdown, root)
        path = report["outputPath"]
        canonical = "content/packages/" + data["bookId"] + "/" + data["chapterId"] + "/part-" + format(data["partNumber"], "02d") + ".json"
        if path != canonical or (root / path).exists() or path in files:
            raise ValueError("Only new canonical packages may be published")
        relative = path[len("content/"):]
        if any(entry["path"] == relative for entry in manifest["packages"]):
            raise ValueError("Refusing to replace an existing release pin")
        raw = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        (root / path).parent.mkdir(parents=True, exist_ok=True)
        (root / path).write_text(raw, encoding="utf-8")
        files[path] = hashlib.sha256(raw.encode()).hexdigest()
        manifest["packages"].append(dict(path=relative, sha256=report["packageSha256"]))
    release = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    (content / "release.json").write_text(release, encoding="utf-8")
    files["content/release.json"] = hashlib.sha256(release.encode()).hexdigest()
    load_selection(content)
    plan.write_text(json.dumps(dict(source=expected, files=files), sort_keys=True), encoding="utf-8")
    return True


def checked_files(expected, plan):
    recorded = json.loads(plan.read_text(encoding="utf-8"))
    if set(recorded) != {"source", "files"} or recorded["source"] != expected:
        raise ValueError("Plan provenance mismatch")
    files = recorded["files"]
    if "content/release.json" not in files or len(files) < 2:
        raise ValueError("Incomplete release plan")
    for path, digest in files.items():
        if path != "content/release.json" and not re.fullmatch(r"content/packages/[a-z0-9-]+/[a-z0-9-]+/part-[0-9]{2,}\.json", path):
            raise ValueError("Unexpected output path")
        if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
            raise ValueError("Output changed after staging")
    status = subprocess.check_output(["git", "status", "--porcelain=v1", "--untracked-files=all", "-z"]).decode()
    entries = [entry for entry in status.split("\0") if entry]
    expected_status = {path: (" M" if path == "content/release.json" else "??") for path in files}
    if {entry[3:]: entry[:2] for entry in entries} != expected_status:
        raise ValueError("Unexpected or staged repository changes")
    return files


def commit(expected, plan):
    from content_selection import load_selection
    guard(expected)
    files = checked_files(expected, plan)
    load_selection(Path("content"))
    git("add", "--", *sorted(files))
    if set(git("diff", "--cached", "--name-only").splitlines()) != set(files):
        raise ValueError("Unexpected staged paths")
    git("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit", "-m", "Publish validated editorial content", "-m", "Editorial source commit: " + expected)
    git("push", "origin", "HEAD:refs/heads/main")
    return git("rev-parse", "HEAD")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["stage", "commit"])
    parser.add_argument("--expected", required=True)
    parser.add_argument("--plan", type=Path, required=True)
    args = parser.parse_args()
    if args.plan.resolve().is_relative_to(Path.cwd().resolve()):
        raise ValueError("Plan must be outside repository")
    result = stage(args.expected, args.plan) if args.mode == "stage" else commit(args.expected, args.plan)
    print(json.dumps(dict(changed=bool(result), sha=result if isinstance(result, str) else None)))


if __name__ == "__main__":
    main()
