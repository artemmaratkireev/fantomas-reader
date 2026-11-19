"""Validate the published navigators and build the shared library database."""
import argparse
import json
import os
from pathlib import Path
import re
import sqlite3
import tempfile


TOKEN_RE = re.compile(r"[^\W_]+(?:['\u2019-][^\W_]+)*", re.UNICODE)


def normalize_token(token: str) -> str:
    return token.lower().replace("\u2019", "'")


def normalize_text_for_comparison(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def load_source_chapter_body(chapter_md_path: Path, keep_scene_breaks: bool = False) -> str:
    lines = chapter_md_path.read_text(encoding="utf-8").splitlines()
    body_lines = []
    skipped_heading = False
    for line in lines:
        stripped = line.strip()
        if not skipped_heading and stripped.startswith("#"):
            skipped_heading = True
            continue
        if stripped == "***" and not keep_scene_breaks:
            continue
        if stripped:
            body_lines.append(stripped)
    return "\n".join(body_lines)


def validate_and_load_chapter(root: Path, chapter_number: int) -> dict:
    book_dir = root / "content" / "books" / "le-pendu-de-londres"
    chapter_key = f"ch{chapter_number:03d}"
    nav_dir = book_dir / "navigator" / chapter_key
    source_md, = (book_dir / "chapters").glob(f"{chapter_number:02d}-*.fr.md")

    meta = json.loads((nav_dir / "meta.json").read_text(encoding="utf-8"))
    if meta.get("bookId") != "le-pendu-de-londres":
        raise ValueError("Unexpected bookId in meta.json")
    if meta.get("chapterId") != f"le-pendu-de-londres-{chapter_key}" or meta.get("chapterNumber") != chapter_number:
        raise ValueError("Unexpected chapter identity in meta.json")
    part_count = meta.get("partCount")
    if not isinstance(part_count, int) or part_count < 1:
        raise ValueError(f"Invalid part count: {part_count}")
    if len(list((nav_dir / "parts").glob("part-*.json"))) != part_count:
        raise ValueError(f"Unexpected number of part files for {chapter_key}")

    parts = []
    reconstructed_fragments = []
    all_tokens = set()

    for part_num in range(1, part_count + 1):
        part_path = nav_dir / "parts" / f"part-{part_num:02d}.json"
        if not part_path.is_file():
            raise ValueError(f"Missing part file: {part_path}")
        part_data = json.loads(part_path.read_text(encoding="utf-8"))
        if part_data.get("partNumber") != part_num:
            raise ValueError(f"Part number mismatch in {part_path}")
        notes = part_data.get("connectionNotes")
        if not isinstance(notes, list) or not notes or any(not isinstance(n, str) or not n.strip() for n in notes):
            raise ValueError(f"Invalid connectionNotes in {part_path}")
        fragments = part_data.get("fragments")
        if not isinstance(fragments, list) or len(fragments) != 22:
            raise ValueError(f"Expected 22 fragments in {part_path}, got {len(fragments) if isinstance(fragments, list) else 'non-list'}")

        for idx, frag in enumerate(fragments, 1):
            if frag.get("index") != idx:
                raise ValueError(f"Fragment index mismatch in {part_path}: expected {idx}, got {frag.get('index')}")
            for field in ("original", "pronunciation", "translation", "explanation"):
                val = frag.get(field)
                if not isinstance(val, str) or not val.strip():
                    raise ValueError(f"Empty {field} in {part_path} fragment {idx}")
            if not isinstance(frag.get("sceneBreakBefore"), bool):
                raise ValueError(f"Invalid sceneBreakBefore in {part_path} fragment {idx}")
            if frag["sceneBreakBefore"]:
                reconstructed_fragments.append("***")
            reconstructed_fragments.append(frag["original"].strip())
            for match in TOKEN_RE.finditer(frag["original"]):
                all_tokens.add(normalize_token(match.group(0)))

        parts.append(part_data)

    source_norm = normalize_text_for_comparison(load_source_chapter_body(source_md, keep_scene_breaks=True))
    recon_norm = normalize_text_for_comparison(" ".join(reconstructed_fragments))
    in_progress = meta.get("inProgress", False)
    if not isinstance(in_progress, bool):
        raise ValueError("inProgress must be a boolean")
    if in_progress:
        if not (source_norm == recon_norm or source_norm.startswith(recon_norm + " ")):
            raise ValueError("Reconstructed chapter text does not match the opening of source markdown")
    elif source_norm != recon_norm:
        raise ValueError("Reconstructed chapter text does not match source markdown")

    glossary = json.loads((nav_dir / "glossary.json").read_text(encoding="utf-8"))
    if not isinstance(glossary, dict):
        raise ValueError("glossary.json must be an object")
    missing_tokens = sorted(t for t in all_tokens if t not in glossary)
    if missing_tokens:
        raise ValueError(f"Missing glossary entries for {len(missing_tokens)} tokens: {missing_tokens[:10]}")

    for token, entry in glossary.items():
        if (
            not isinstance(entry, list)
            or len(entry) != 2
            or not isinstance(entry[0], str)
            or not entry[0].strip()
            or not isinstance(entry[1], str)
            or not entry[1].strip()
        ):
            raise ValueError(f"Invalid glossary entry for {token!r}")

    return {
        "meta": meta,
        "parts": parts,
        "glossary": glossary,
        "token_count": len(all_tokens),
    }


def build_sqlite(chapters: list[dict], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix="library_", suffix=".sqlite", dir=str(output_path.parent))
    os.close(fd)
    tmp_path = Path(tmp_name)
    try:
        if tmp_path.exists():
            tmp_path.unlink()
        conn = sqlite3.connect(str(tmp_path))
        try:
            conn.executescript(
                """
                PRAGMA journal_mode = DELETE;
                PRAGMA foreign_keys = ON;

                CREATE TABLE books (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    authors_json TEXT NOT NULL,
                    original_language TEXT NOT NULL
                );

                CREATE TABLE chapters (
                    id TEXT PRIMARY KEY,
                    book_id TEXT NOT NULL REFERENCES books(id),
                    chapter_number INTEGER NOT NULL,
                    title_fr TEXT NOT NULL,
                    title_ru TEXT NOT NULL,
                    part_count INTEGER NOT NULL,
                    UNIQUE(book_id, chapter_number)
                );

                CREATE TABLE parts (
                    chapter_id TEXT NOT NULL REFERENCES chapters(id),
                    part_number INTEGER NOT NULL,
                    connection_notes_json TEXT NOT NULL,
                    fragment_count INTEGER NOT NULL,
                    PRIMARY KEY(chapter_id, part_number)
                );

                CREATE TABLE fragments (
                    chapter_id TEXT NOT NULL,
                    part_number INTEGER NOT NULL,
                    fragment_index INTEGER NOT NULL,
                    original TEXT NOT NULL,
                    pronunciation TEXT NOT NULL,
                    translation TEXT NOT NULL,
                    explanation TEXT NOT NULL,
                    scene_break_before INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY(chapter_id, part_number, fragment_index),
                    FOREIGN KEY(chapter_id, part_number) REFERENCES parts(chapter_id, part_number)
                );

                CREATE TABLE glossary (
                    chapter_id TEXT NOT NULL REFERENCES chapters(id),
                    token TEXT NOT NULL,
                    pronunciation TEXT NOT NULL,
                    meaning TEXT NOT NULL,
                    PRIMARY KEY(chapter_id, token)
                );
                """
            )

            # Both published chapters belong to this book.
            meta = chapters[0]["meta"]
            conn.execute(
                "INSERT INTO books (id, title, authors_json, original_language) VALUES (?, ?, ?, ?)",
                (
                    meta["bookId"],
                    meta["bookTitle"],
                    json.dumps(meta["authors"], ensure_ascii=False),
                    meta["originalLanguage"],
                ),
            )
            for data in chapters:
                meta = data["meta"]
                conn.execute(
                    "INSERT INTO chapters (id, book_id, chapter_number, title_fr, title_ru, part_count) VALUES (?, ?, ?, ?, ?, ?)",
                    (
                        meta["chapterId"],
                        meta["bookId"],
                        meta["chapterNumber"],
                        meta["titleFr"],
                        meta["titleRu"],
                        meta["partCount"],
                    ),
                )

                for part in data["parts"]:
                    part_num = part["partNumber"]
                    fragments = part["fragments"]
                    conn.execute(
                        "INSERT INTO parts (chapter_id, part_number, connection_notes_json, fragment_count) VALUES (?, ?, ?, ?)",
                        (
                            meta["chapterId"],
                            part_num,
                            json.dumps(part["connectionNotes"], ensure_ascii=False),
                            len(fragments),
                        ),
                    )
                    conn.executemany(
                        """
                        INSERT INTO fragments (
                            chapter_id, part_number, fragment_index,
                            original, pronunciation, translation, explanation, scene_break_before
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        [
                            (
                                meta["chapterId"],
                                part_num,
                                frag["index"],
                                frag["original"],
                                frag["pronunciation"],
                                frag["translation"],
                                frag["explanation"],
                                1 if frag["sceneBreakBefore"] else 0,
                            )
                            for frag in fragments
                        ],
                    )

                conn.executemany(
                    "INSERT INTO glossary (chapter_id, token, pronunciation, meaning) VALUES (?, ?, ?, ?)",
                    [
                        (meta["chapterId"], token, entry[0], entry[1])
                        for token, entry in sorted(data["glossary"].items())
                    ],
                )
            conn.commit()

        finally:
            conn.close()
        os.replace(tmp_path, output_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", type=Path, default=None)
    args = parser.parse_args()

    output_path = args.output or (args.root / "app" / "public" / "library.sqlite")
    nav_dir = args.root / "content" / "books" / "le-pendu-de-londres" / "navigator"
    chapters = [validate_and_load_chapter(args.root, int(p.parent.name[2:]))
                for p in sorted(nav_dir.glob("ch[0-9][0-9][0-9]/meta.json"))]
    build_sqlite(chapters, output_path)
    print(
        json.dumps(
            {
                "output": str(output_path),
                "parts": sum(len(ch["parts"]) for ch in chapters),
                "fragments": sum(len(p["fragments"]) for ch in chapters for p in ch["parts"]),
                "glossaryTokens": sum(len(ch["glossary"]) for ch in chapters),
            }
        )
    )


if __name__ == "__main__":
    main()
