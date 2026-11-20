"""Compile legacy content plus selected packages into generated release artifacts."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import sqlite3
import sys
import tempfile

from content_packages import compact, integer, normalize, package_digest, read_json, require, source_body, text, words
from content_selection import chapter_registry, load_selection, local_file


SCHEMA = """
PRAGMA foreign_keys = ON;
PRAGMA user_version = 2;
CREATE TABLE books (id TEXT PRIMARY KEY, title TEXT NOT NULL, authors_json TEXT NOT NULL, original_language TEXT NOT NULL);
CREATE TABLE chapters (id TEXT PRIMARY KEY, book_id TEXT NOT NULL REFERENCES books(id), chapter_number INTEGER NOT NULL, title_fr TEXT NOT NULL, title_ru TEXT NOT NULL, part_count INTEGER NOT NULL, UNIQUE(book_id, chapter_number));
CREATE TABLE parts (chapter_id TEXT NOT NULL REFERENCES chapters(id), part_number INTEGER NOT NULL, connection_notes_json TEXT NOT NULL, fragment_count INTEGER NOT NULL, PRIMARY KEY(chapter_id, part_number));
CREATE TABLE fragments (chapter_id TEXT NOT NULL, part_number INTEGER NOT NULL, fragment_index INTEGER NOT NULL, original TEXT NOT NULL, pronunciation TEXT NOT NULL, translation TEXT NOT NULL, explanation TEXT NOT NULL, scene_break_before INTEGER NOT NULL, PRIMARY KEY(chapter_id, part_number, fragment_index), FOREIGN KEY(chapter_id, part_number) REFERENCES parts(chapter_id, part_number));
CREATE TABLE glossary (chapter_id TEXT NOT NULL REFERENCES chapters(id), token TEXT NOT NULL, pronunciation TEXT NOT NULL, meaning TEXT NOT NULL, PRIMARY KEY(chapter_id, token));
CREATE TABLE part_glossary (chapter_id TEXT NOT NULL, part_number INTEGER NOT NULL, token TEXT NOT NULL, pronunciation TEXT NOT NULL, meaning TEXT NOT NULL, PRIMARY KEY(chapter_id, part_number, token), FOREIGN KEY(chapter_id, part_number) REFERENCES parts(chapter_id, part_number));
CREATE TABLE vocabulary (chapter_id TEXT NOT NULL, part_number INTEGER NOT NULL, word_index INTEGER NOT NULL, original TEXT NOT NULL, pronunciation TEXT NOT NULL, translation TEXT NOT NULL, reverse_answer TEXT NOT NULL, reverse_prompt TEXT NOT NULL, PRIMARY KEY(chapter_id, part_number, word_index), FOREIGN KEY(chapter_id, part_number) REFERENCES parts(chapter_id, part_number));
CREATE TABLE release_info (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""


def collect_original(parts):
    chunks = []
    for part in parts:
        for fragment in part["fragments"]:
            if fragment["sceneBreakBefore"]:
                chunks.append("***")
            chunks.append(fragment["original"])
    return compact(" ".join(chunks))


def load_books(root):
    result = {}
    for entry in read_json(local_file(root, "catalog.json"))["books"]:
        path = local_file(root, entry["manifest"])
        book = read_json(path)
        require(book["id"] == entry["id"] and book["id"] not in result, "Invalid catalog book")
        text(book["title"], "book.title")
        require(book["originalLanguage"] == "fr", "This reader version requires French source books")
        require(isinstance(book["authors"], list) and bool(book["authors"]), "Missing book authors")
        for author in book["authors"]:
            text(author, "author")
        result[book["id"]] = {"book": book, "directory": path.parent}
    return result


def empty_chapter(root, record, book, chapter_id):
    raw = record["source"].read_bytes()
    original = raw.decode("utf-8")
    first = next((line for line in original.lstrip("\ufeff").splitlines() if line.strip()), "")
    heading = re.match(r"^ {0,3}#{1,6}\s+(.+?)\s*$", first)
    require(heading is not None, "Missing initial chapter heading")
    integer(record["chapterNumber"], "chapterNumber")
    meta = {"bookId": book["id"], "bookTitle": book["title"], "authors": book["authors"], "originalLanguage": book["originalLanguage"], "chapterId": chapter_id, "chapterNumber": record["chapterNumber"], "titleFr": re.sub(r"\s+#+\s*$", "", heading.group(1)), "titleRu": "", "partCount": 0}
    return {"meta": meta, "parts": [], "glossary": {}, "partGlossaries": {}, "vocabulary": {}, "body": source_body(original), "end": 0, "source": {"path": record["source"].relative_to(root).as_posix(), "sha256": hashlib.sha256(raw).hexdigest()}}


def load_legacy(root, registry, books):
    chapters, consumed = {}, set()
    for chapter_id, record in registry.items():
        book = books[record["bookId"]]
        nav = book["directory"] / "navigator" / ("ch" + format(record["chapterNumber"], "03d"))
        if not (nav / "meta.json").exists():
            continue
        relative = nav.relative_to(root).as_posix()
        meta_path = local_file(root, relative + "/meta.json")
        consumed.add(meta_path)
        meta = read_json(meta_path)
        require(meta["bookId"] == record["bookId"] and meta["chapterId"] == chapter_id and meta["chapterNumber"] == record["chapterNumber"], "Legacy chapter identity mismatch")
        integer(meta["partCount"], "legacy partCount")
        require(type(meta.get("inProgress", False)) is bool, "Invalid legacy inProgress")
        require(len(list((nav / "parts").glob("part-*.json"))) == meta["partCount"], "Unexpected legacy part files")
        state = empty_chapter(root, record, book["book"], chapter_id)
        for number in range(1, meta["partCount"] + 1):
            part = read_json(local_file(root, relative + "/parts/part-" + format(number, "02d") + ".json"))
            require(type(part["partNumber"]) is int and part["partNumber"] == number, "Legacy part number mismatch")
            require(isinstance(part["connectionNotes"], list) and bool(part["connectionNotes"]), "Missing legacy connection notes")
            for note in part["connectionNotes"]:
                text(note, "legacy connection note")
            require(isinstance(part["fragments"], list) and len(part["fragments"]) == 22, "Legacy part must have 22 fragments")
            for index, fragment in enumerate(part["fragments"], 1):
                require(type(fragment["index"]) is int and fragment["index"] == index, "Legacy fragment index mismatch")
                for field in ("original", "pronunciation", "translation", "explanation"):
                    text(fragment[field], "legacy fragment " + field)
                require(type(fragment["sceneBreakBefore"]) is bool, "Invalid legacy scene marker")
            state["parts"].append(part)
        prefix = collect_original(state["parts"])
        require(prefix == state["body"] or state["body"].startswith(prefix + " "), "Legacy content does not match source prefix")
        require(meta.get("inProgress", False) or prefix == state["body"], "Incomplete legacy chapter requires inProgress")
        glossary = read_json(local_file(root, relative + "/glossary.json"))
        require(isinstance(glossary, dict), "Invalid legacy glossary")
        tokens = {normalize(word) for part in state["parts"] for fragment in part["fragments"] for word in words(fragment["original"])}
        require(tokens <= glossary.keys(), "Missing legacy glossary hints")
        for entry in glossary.values():
            require(isinstance(entry, list) and len(entry) == 2, "Invalid legacy glossary entry")
            for value in entry:
                text(value, "legacy glossary value")
        state["glossary"] = glossary
        state["end"] = len(prefix)
        for field in ("titleFr", "titleRu"):
            require(isinstance(meta[field], str), "Invalid legacy title")
            state["meta"][field] = meta[field]
        chapters[chapter_id] = state
    for book in books.values():
        for path in (book["directory"] / "navigator").glob("ch*/meta.json"):
            require(path.resolve() in consumed, "Unregistered legacy navigator: " + str(path))
    return chapters


def assemble(content_root, manifest_path="release.json"):
    root = Path(content_root).resolve(strict=True)
    selected = load_selection(root, manifest_path)
    registry = chapter_registry(root)
    books = load_books(root)
    chapters = load_legacy(root, registry, books)
    for item in selected["packages"]:
        data = item["data"]
        require(package_digest(data) == item["sha256"], "Package changed after validation")
        chapter_id = data["chapterId"]
        if chapter_id not in chapters:
            chapters[chapter_id] = empty_chapter(root, registry[chapter_id], books[data["bookId"]]["book"], chapter_id)
        state = chapters[chapter_id]
        number = data["partNumber"]
        require(number == len(state["parts"]) + 1, "Package must append to published parts; replacements and gaps are forbidden")
        require(data["source"]["start"] == state["end"] + (1 if state["parts"] else 0), "Package does not continue the published source prefix")
        require(data["source"]["sha256"] == state["source"]["sha256"], "Chapter source changed during compilation")
        state["parts"].append({"partNumber": number, "connectionNotes": data["connectionNotes"], "fragments": data["fragments"]})
        state["partGlossaries"][number] = data["glossary"]
        state["vocabulary"][number] = data["vocabulary"]
        state["end"] = data["source"]["end"]
    for state in chapters.values():
        state["meta"]["partCount"] = len(state["parts"])
        state["complete"] = state["end"] == len(state["body"])
        require(collect_original(state["parts"]) == state["body"][:state["end"]], "Combined chapter prefix mismatch")
    ordered = sorted(chapters.values(), key=lambda state: (state["meta"]["bookId"], state["meta"]["chapterNumber"]))
    return {"manifestSha256": selected["manifestSha256"], "packages": [{"path": item["path"], "sha256": item["sha256"]} for item in selected["packages"]], "chapters": ordered}


def fingerprint(model):
    fields = ("meta", "parts", "glossary", "partGlossaries", "vocabulary", "source")
    return package_digest({"manifestSha256": model["manifestSha256"], "chapters": [{key: state[key] for key in fields} for state in model["chapters"]]})


def write_database(model, path):
    path = Path(path)
    require(not path.exists(), "Database output must be a new staging file")
    connection = sqlite3.connect(path)
    try:
        connection.executescript(SCHEMA)
        book_ids = set()
        for state in model["chapters"]:
            meta = state["meta"]
            book_id, chapter_id = meta["bookId"], meta["chapterId"]
            if book_id not in book_ids:
                connection.execute("INSERT INTO books VALUES (?,?,?,?)", (book_id, meta["bookTitle"], json.dumps(meta["authors"], ensure_ascii=False), meta["originalLanguage"]))
                book_ids.add(book_id)
            connection.execute("INSERT INTO chapters VALUES (?,?,?,?,?,?)", (chapter_id, book_id, meta["chapterNumber"], meta["titleFr"], meta["titleRu"], len(state["parts"])))
            for part in state["parts"]:
                number = part["partNumber"]
                connection.execute("INSERT INTO parts VALUES (?,?,?,?)", (chapter_id, number, json.dumps(part["connectionNotes"], ensure_ascii=False), len(part["fragments"])))
                for fragment in part["fragments"]:
                    connection.execute("INSERT INTO fragments VALUES (?,?,?,?,?,?,?,?)", (chapter_id, number, fragment["index"], fragment["original"], fragment["pronunciation"], fragment["translation"], fragment["explanation"], int(fragment["sceneBreakBefore"])))
            for token, entry in sorted(state["glossary"].items()):
                connection.execute("INSERT INTO glossary VALUES (?,?,?,?)", (chapter_id, token, *entry))
            for number, glossary in sorted(state["partGlossaries"].items()):
                for token, entry in sorted(glossary.items()):
                    connection.execute("INSERT INTO part_glossary VALUES (?,?,?,?,?)", (chapter_id, number, token, *entry))
            for number, entries in sorted(state["vocabulary"].items()):
                for index, entry in enumerate(entries, 1):
                    connection.execute("INSERT INTO vocabulary VALUES (?,?,?,?,?,?,?,?)", (chapter_id, number, index, entry["original"], entry["pronunciation"], entry["translation"], entry["reverseAnswer"], entry.get("reversePrompt", entry["translation"])))
        connection.execute("INSERT INTO release_info VALUES (?,?)", ("manifestSha256", model["manifestSha256"]))
        connection.execute("INSERT INTO release_info VALUES (?,?)", ("releaseFingerprint", fingerprint(model)))
        require(not connection.execute("PRAGMA foreign_key_check").fetchall(), "Foreign key integrity failure")
        require(connection.execute("PRAGMA integrity_check").fetchone()[0] == "ok", "Database integrity failure")
        expected = sum(len(part["fragments"]) for state in model["chapters"] for part in state["parts"])
        require(connection.execute("SELECT COUNT(*) FROM fragments").fetchone()[0] == expected, "Fragment count mismatch")
        connection.commit()
    finally:
        connection.close()


def runtime_metadata(model, database_sha):
    chapters, vocabulary = [], []
    for state in model["chapters"]:
        meta = state["meta"]
        chapters.append({"bookId": meta["bookId"], "chapterId": meta["chapterId"], "chapterNumber": meta["chapterNumber"], "partCount": len(state["parts"]), "complete": state["complete"]})
        for number, entries in sorted(state["vocabulary"].items()):
            vocabulary.append({"bookId": meta["bookId"], "bookTitle": meta["bookTitle"], "chapterId": meta["chapterId"], "chapterNumber": meta["chapterNumber"], "partNumber": number, "words": entries})
    return {"schemaVersion": 1, "manifestSha256": model["manifestSha256"], "releaseFingerprint": fingerprint(model), "librarySha256": database_sha, "packages": model["packages"], "chapters": chapters, "vocabulary": vocabulary}


def compile_release(content_root, output_dir, manifest_path="release.json"):
    root = Path(content_root).resolve(strict=True)
    output = Path(output_dir).resolve()
    require(not output.is_relative_to(root) and not root.is_relative_to(output), "Generated output must be separate from content sources and their ancestors")
    model = assemble(root, manifest_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".content-release-", dir=output.parent) as staging:
        database = Path(staging) / "library.sqlite"
        write_database(model, database)
        digest = hashlib.sha256(database.read_bytes()).hexdigest()
        metadata = runtime_metadata(model, digest)
        metadata_path = Path(staging) / "content-release.json"
        metadata_path.write_text(json.dumps(metadata, ensure_ascii=False, sort_keys=True, indent=2) + "\n", encoding="utf-8")
        output.mkdir(parents=True, exist_ok=True)
        os.replace(database, output / "library.sqlite")
        os.replace(metadata_path, output / "content-release.json")
    return {"outputDirectory": str(output), "chapterCount": len(model["chapters"]), "partCount": sum(len(state["parts"]) for state in model["chapters"]), "releaseFingerprint": metadata["releaseFingerprint"], "librarySha256": digest}


def main():
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--content-root", type=Path, default=root / "content")
    parser.add_argument("--output-dir", type=Path, default=root / "build/content")
    parser.add_argument("--manifest", default="release.json")
    args = parser.parse_args()
    try:
        print(json.dumps({"valid": True, **compile_release(args.content_root, args.output_dir, args.manifest)}, ensure_ascii=False, indent=2))
        return 0
    except (OSError, ValueError, TypeError, KeyError, sqlite3.Error) as error:
        print(json.dumps({"valid": False, "error": str(error)}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
