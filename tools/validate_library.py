"""Check library links and basic metadata; not a JSON Schema validator."""
import argparse
import json
from pathlib import Path, PurePosixPath
import re


def local_file(base, value):
    if not isinstance(value, str) or not value or "\\" in value:
        raise ValueError(f"Invalid local path: {value!r}")
    relative = PurePosixPath(value)
    if relative.is_absolute() or ".." in relative.parts or ":" in value:
        raise ValueError(f"Unsafe local path: {value!r}")
    base = Path(base).resolve()
    target = (base / value).resolve()
    if not target.is_relative_to(base) or not target.is_file():
        raise ValueError(f"Missing or unsafe file: {value}")
    return target


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def claim(seen, value):
    if not isinstance(value, str) or not value.strip() or value in seen:
        raise ValueError(f"Invalid or duplicate identifier: {value!r}")
    seen.add(value)


def validate(root):
    content = Path(root) / "content"
    catalog = read_json(content / "catalog.json")
    if type(catalog.get("schemaVersion")) is not int or catalog["schemaVersion"] != 1:
        raise ValueError("Unsupported catalog schemaVersion")
    if not isinstance(catalog.get("books"), list):
        raise ValueError("books must be an array")
    ids, manifests, chapter_count = set(), set(), 0
    for entry in catalog["books"]:
        claim(ids, entry["id"])
        manifest = local_file(content, entry["manifest"])
        if manifest in manifests:
            raise ValueError("Duplicate manifest")
        manifests.add(manifest)
        book = read_json(manifest)
        if type(book.get("schemaVersion")) is not int or book["schemaVersion"] != 1 or book.get("id") != entry["id"]:
            raise ValueError("Book version or identifier mismatch")
        if not isinstance(book.get("title"), str) or not book["title"].strip():
            raise ValueError("Missing book title")
        authors = book.get("authors")
        if not isinstance(authors, list) or not authors or any(not isinstance(a, str) or not a.strip() for a in authors):
            raise ValueError("Invalid authors")
        languages = book.get("availableTextLanguages")
        if not isinstance(languages, list) or not languages or any(x not in ("fr", "ru", "en") for x in languages) or len(set(languages)) != len(languages):
            raise ValueError("Invalid availableTextLanguages")
        if book.get("originalLanguage") not in languages:
            raise ValueError("Original language is unavailable")
        if book.get("chapterTitleSource") != "first-markdown-heading":
            raise ValueError("Unsupported chapter title source")
        chapters = book.get("chapters")
        if not isinstance(chapters, list) or not chapters:
            raise ValueError("Book needs chapters")
        paths = set()
        for number, chapter in enumerate(chapters, 1):
            claim(ids, chapter["id"])
            if type(chapter.get("number")) is not int or chapter["number"] != number:
                raise ValueError("Chapter numbers must be ordered and contiguous from 1")
            texts = chapter.get("texts")
            if not isinstance(texts, dict) or set(texts) != set(languages):
                raise ValueError("Chapter languages differ from book languages")
            for value in texts.values():
                path = local_file(manifest.parent, value)
                if path in paths:
                    raise ValueError("Repeated chapter text path")
                paths.add(path)
                text = path.read_text(encoding="utf-8")
                if not re.search(r"^#{1,6} +\S.*$", text, re.MULTILINE):
                    raise ValueError(f"Missing Markdown heading: {value}")
            for attachment in chapter.get("attachments", []):
                if attachment.get("type") != "image":
                    raise ValueError("Unsupported attachment type")
                local_file(manifest.parent, attachment["path"])
            chapter_count += 1
    return {"books": len(manifests), "chapters": chapter_count}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    try:
        print(json.dumps(validate(args.root)))
    except (ValueError, OSError, KeyError, TypeError, AttributeError) as error:
        parser.exit(1, f"Library validation failed: {error}\n")
