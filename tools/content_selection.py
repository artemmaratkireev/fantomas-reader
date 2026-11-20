"""Resolve an explicit, hash-bound package selection without publishing it."""
import argparse
import json
from pathlib import Path, PurePosixPath
import re
import sys

from content_packages import object_fields, package_digest, read_json, require, validate_package


def local_file(root, relative):
    require(isinstance(relative, str) and relative and not relative.startswith("/") and "\\" not in relative and ":" not in relative and all(p not in ("", ".", "..") for p in relative.split("/")), "Unsafe content path")
    root = Path(root).resolve(strict=True)
    target = (root / relative).resolve(strict=True)
    require(target.is_relative_to(root) and target.is_file(), "Content path escapes root or is not a file")
    return target


def chapter_registry(root):
    catalog = read_json(local_file(root, "catalog.json"))
    require(isinstance(catalog, dict) and isinstance(catalog.get("books"), list), "Invalid catalog")
    chapters, book_ids = {}, set()
    for entry in catalog["books"]:
        book_path = local_file(root, entry["manifest"])
        book = read_json(book_path)
        require(book["id"] == entry["id"] and book["id"] not in book_ids, "Invalid or duplicate catalog book")
        book_ids.add(book["id"])
        for chapter in book["chapters"]:
            require(chapter["id"] not in chapters, "Duplicate catalog chapter")
            relative = (PurePosixPath(entry["manifest"]).parent / chapter["texts"][book["originalLanguage"]]).as_posix()
            chapters[chapter["id"]] = {"bookId": book["id"], "chapterNumber": chapter["number"], "source": local_file(root, relative)}
    return chapters


def load_selection(content_root, manifest_path="release.json"):
    root = Path(content_root).resolve(strict=True)
    manifest = read_json(local_file(root, manifest_path))
    object_fields(manifest, ("schemaVersion", "packages"))
    require(type(manifest["schemaVersion"]) is int and manifest["schemaVersion"] == 1, "Unsupported release schemaVersion")
    require(isinstance(manifest["packages"], list), "Release packages must be an array")
    registry = chapter_registry(root)
    selected, paths, identities = [], set(), set()
    for entry in manifest["packages"]:
        object_fields(entry, ("path", "sha256"))
        path = entry["path"]
        require(isinstance(path, str) and path.startswith("packages/") and path.endswith(".json"), "Select a JSON file under packages/")
        require(path not in paths, "Duplicate selected path")
        paths.add(path)
        require(isinstance(entry["sha256"], str) and re.fullmatch(r"[0-9a-f]{64}", entry["sha256"]), "Invalid package pin")
        data = read_json(local_file(root, path))
        report = validate_package(data, root)
        require(report["packageSha256"] == entry["sha256"], "Approved package hash mismatch: " + path)
        identity = (data["bookId"], data["chapterId"], data["partNumber"])
        require(identity not in identities, "Duplicate selected package identity")
        identities.add(identity)
        expected = "packages/" + data["bookId"] + "/" + data["chapterId"] + "/part-" + format(data["partNumber"], "02d") + ".json"
        require(path == expected, "Package path must match its canonical identity")
        chapter = registry.get(data["chapterId"])
        require(chapter is not None and chapter["bookId"] == data["bookId"], "Package chapter is not registered in its catalog book")
        require(local_file(root, data["source"]["path"]) == chapter["source"], "Package source differs from the catalog source")
        selected.append({"path": path, "sha256": entry["sha256"], "data": data, "validation": report})
    selected.sort(key=lambda item: (item["data"]["bookId"], item["data"]["chapterId"], item["data"]["partNumber"]))
    for previous, current in zip(selected, selected[1:]):
        before, after = previous["data"], current["data"]
        if (before["bookId"], before["chapterId"]) == (after["bookId"], after["chapterId"]):
            require(after["partNumber"] == before["partNumber"] + 1, "Selected parts within a chapter must be consecutive")
            require(after["source"]["start"] == before["source"]["end"] + 1, "Selected source ranges have a gap or overlap")
    return {"manifestSha256": package_digest(manifest), "packages": selected}


def selection_report(selection):
    return {"manifestSha256": selection["manifestSha256"], "selectedPackageCount": len(selection["packages"]), "packages": [{"path": item["path"], "sha256": item["sha256"], **item["validation"]} for item in selection["packages"]]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--content-root", type=Path, default=Path(__file__).resolve().parents[1] / "content")
    parser.add_argument("--manifest", default="release.json")
    args = parser.parse_args()
    try:
        result = load_selection(args.content_root, args.manifest)
        print(json.dumps({"valid": True, **selection_report(result)}, ensure_ascii=False, indent=2))
        return 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        print(json.dumps({"valid": False, "error": str(error)}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
