"""Convert approved language Markdown v1 to a validated content package."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

from content_packages import compact, normalize, read_json, require, source_body, validate_package, words

SECTIONS = ["Metadata", "Boundaries and Connections", "Study Fragments", "Complete Hint Glossary", "Exam Vocabulary", "Editorial Exceptions", "Questions for Approval"]
BOUNDARIES = ["End of the Previous Part", "Start of This Part", "End of This Part", "Start of the Next Part", "Narrative Connection"]
FRAGMENT_FIELDS = ["Scene Break Before This Fragment", "Original", "Pronunciation", "Translation", "Explanation"]
HINT_FIELDS = ["Source Form", "Pronunciation", "Contextual Meaning"]
EXAM_FIELDS = ["French Form", "Pronunciation", "Forward Exam Translation", "Reverse Exam Prompt", "Reverse Exam Answer"]


def split_sections(value, level):
    matches = list(re.finditer(r"(?m)^(#{1,6}) (.+)$", value))
    require(all(len(m[1]) >= level for m in matches), "Unexpected heading level")
    matches = [m for m in matches if len(m[1]) == level]
    prefix = value[:matches[0].start()].strip() if matches else value.strip()
    entries = [(m[2], value[m.end():matches[i + 1].start() if i + 1 < len(matches) else len(value)].strip()) for i, m in enumerate(matches)]
    return prefix, entries


def fields(value, level, expected):
    prefix, entries = split_sections(value, level)
    require(not prefix and [k for k, _ in entries] == expected, "Expected ordered fields: " + ", ".join(expected))
    require(all(v.strip() for _, v in entries), "Empty field")
    require(not any(re.search(r"(?m)^#{1,6} ", v) for _, v in entries), "Unexpected nested heading")
    return dict(entries)


def numbered(value, label, expected=None):
    prefix, entries = split_sections(value, 3)
    require(not prefix and entries, "Expected " + label + " blocks")
    require([k for k, _ in entries] == [label + " " + str(i) for i in range(1, len(entries) + 1)], "Invalid " + label + " numbering")
    require(expected is None or len(entries) == expected, "Expected " + str(expected) + " " + label + " blocks")
    return [v for _, v in entries]


def safe_path(root, relative):
    require(not Path(relative).is_absolute() and "\\" not in relative and ":" not in relative and all(p not in ("", ".", "..") for p in relative.split("/")), "Unsafe path")
    target = (root / relative).resolve()
    require(target.is_relative_to(root.resolve()), "Path escapes repository")
    return target


def convert(markdown_path, repo_root):
    root = Path(repo_root).resolve(strict=True)
    markdown_path = Path(markdown_path).resolve(strict=True)
    require(markdown_path.is_relative_to(root), "Markdown escapes repository")
    raw = markdown_path.read_bytes()
    value = raw.decode("utf-8-sig")
    require(not re.search(r"(?m)^\[[^\n]*\]\s*$|^\s*(```|~~~)", value), "Unfilled placeholder or unsupported code fence")
    lines = value.splitlines()
    require(lines and lines[0] == "# Part Language Content", "Invalid document title")
    prefix, entries = split_sections("\n".join(lines[1:]), 2)
    require(prefix == "Template version: 1", "Unsupported template version")
    require([k for k, _ in entries] == SECTIONS, "Invalid, missing, duplicate, or reordered section")
    sections = dict(entries)
    meta_lines = sections["Metadata"].splitlines()
    meta_keys = ["Book", "Book ID", "Chapter", "Chapter ID", "Part", "Source"]
    require(len(meta_lines) == len(meta_keys), "Invalid metadata fields")
    metadata = {}
    for key, line in zip(meta_keys, meta_lines):
        require(line.startswith("- " + key + ": "), "Expected metadata: " + key)
        metadata[key] = line[len(key) + 4:].strip()
        require(bool(metadata[key]), "Empty metadata: " + key)
    book, chapter = metadata["Book ID"], metadata["Chapter ID"]
    require(all(re.fullmatch(r"[a-z0-9][a-z0-9-]*", x) for x in (book, chapter)), "Invalid book or chapter ID")
    require(bool(re.fullmatch(r"[1-9][0-9]*", metadata["Part"])), "Invalid part number")
    part = int(metadata["Part"])
    identity = book + "/" + chapter + "/part-" + str(part).zfill(2)
    expected_input = safe_path(root, "content/editorial/" + identity + ".md")
    require(markdown_path == expected_input, "Markdown path does not match metadata")
    source_relative = metadata["Source"]
    require(source_relative.startswith("content/books/" + book + "/") and source_relative.endswith(".md"), "Invalid source location")
    source_path = safe_path(root, source_relative)
    content_root = (root / "content").resolve(strict=True)
    require(source_path.is_relative_to(content_root), "Source escapes content root")
    source_raw = source_path.read_bytes()
    source_sha = hashlib.sha256(source_raw).hexdigest()
    body = source_body(source_raw.decode("utf-8"))
    boundary = fields(sections["Boundaries and Connections"], 3, BOUNDARIES)
    fragments = []
    for index, block in enumerate(numbered(sections["Study Fragments"], "Fragment", 22), 1):
        item = fields(block, 4, FRAGMENT_FIELDS)
        require(item[FRAGMENT_FIELDS[0]] in ("Yes", "No"), "Scene break must be Yes or No")
        fragments.append(dict(index=index, original=item["Original"], pronunciation=item["Pronunciation"], translation=item["Translation"], explanation=item["Explanation"], sceneBreakBefore=item[FRAGMENT_FIELDS[0]] == "Yes"))
    glossary = {}
    for block in numbered(sections["Complete Hint Glossary"], "Hint"):
        item = fields(block, 4, HINT_FIELDS)
        form = item["Source Form"]
        require(words(form) == [form], "Hint must contain one source-form token")
        key = normalize(form)
        require(key not in glossary, "Duplicate normalized hint: " + key)
        glossary[key] = [item["Pronunciation"], item["Contextual Meaning"]]
    source_forms = {w for f in fragments for w in words(f["original"])}
    for block in numbered(sections["Complete Hint Glossary"], "Hint"):
        require(fields(block, 4, HINT_FIELDS)["Source Form"] in source_forms, "Hint form not present in original")
    vocabulary = []
    for block in numbered(sections["Exam Vocabulary"], "Exam Word", 10):
        item = fields(block, 4, EXAM_FIELDS)
        original, answer = item["French Form"], item["Reverse Exam Answer"]
        require(original == answer and words(original) == [original] and original in source_forms, "Exam answer must equal one exact source-form word")
        require(normalize(original) in glossary, "Missing exam hint")
        require(item["Pronunciation"] == glossary[normalize(original)][0], "Exam pronunciation differs from hint")
        vocabulary.append(dict(original=original, pronunciation=item["Pronunciation"], translation=item["Forward Exam Translation"], reversePrompt=item["Reverse Exam Prompt"], reverseAnswer=answer))
    exceptions = []
    if sections["Editorial Exceptions"] != "None":
        for block in numbered(sections["Editorial Exceptions"], "Exception"):
            item = fields(block, 4, ["Fragment", "Type", "Justification"])
            require(bool(re.fullmatch(r"[1-9][0-9]*", item["Fragment"])), "Invalid exception fragment")
            require(item["Type"] in ("Length", "Source Ambiguity"), "Invalid exception type")
            exceptions.append(dict(fragmentIndex=int(item["Fragment"]), kind={"Length": "length", "Source Ambiguity": "source-ambiguity"}[item["Type"]], reason=item["Justification"]))
    require(sections["Questions for Approval"] == "None", "Unresolved editorial questions")
    if part == 1:
        require(boundary[BOUNDARIES[0]] == "Start of chapter", "Expected Start of chapter")
        begin = 0
    else:
        previous_path = safe_path(root, "content/packages/" + book + "/" + chapter + "/part-" + str(part - 1).zfill(2) + ".json")
        require(previous_path.is_file(), "Previous canonical package required for continuity")
        previous = read_json(previous_path)
        validate_package(previous, content_root)
        require((previous["bookId"], previous["chapterId"], previous["partNumber"]) == (book, chapter, part - 1), "Previous package identity mismatch")
        require(previous["source"]["path"] == source_relative[len("content/"):] and previous["source"]["sha256"] == source_sha, "Previous package uses a different source")
        previous_end = previous["source"]["end"]
        require(body[previous_end:previous_end + 1] == " ", "No source continuation after previous part")
        begin = previous_end + 1
        require(body[:previous_end].endswith(compact(boundary[BOUNDARIES[0]])), "Previous boundary quote mismatch")
    chunks = []
    for fragment in fragments:
        if fragment["sceneBreakBefore"]:
            chunks.append("***")
        chunks.append(fragment["original"])
    rebuilt = compact(" ".join(chunks))
    end = begin + len(rebuilt)
    require(body[begin:end] == rebuilt, "Original does not continue the exact source")
    require(compact(fragments[0]["original"]).startswith(compact(boundary[BOUNDARIES[1]])), "Opening boundary quote mismatch")
    require(compact(fragments[-1]["original"]).endswith(compact(boundary[BOUNDARIES[2]])), "Closing boundary quote mismatch")
    rest = body[end:].strip()
    if rest.startswith("*** "):
        rest = rest[4:].lstrip()
    if boundary[BOUNDARIES[3]] == "End of chapter":
        require(not rest, "Source continues after claimed chapter end")
    else:
        require(bool(rest) and rest.startswith(compact(boundary[BOUNDARIES[3]])), "Next boundary quote mismatch")
    data = dict(schemaVersion=1, bookId=book, chapterId=chapter, partNumber=part,
                source=dict(path=source_relative[len("content/"):], sha256=source_sha, start=begin, end=end),
                connectionNotes=[boundary[key] for key in BOUNDARIES], fragments=fragments,
                glossary=dict(sorted(glossary.items())), vocabulary=vocabulary, editorialExceptions=exceptions)
    report = validate_package(data, content_root)
    report.update(editorialPath=markdown_path.relative_to(root).as_posix(), editorialSha256=hashlib.sha256(raw).hexdigest(), outputPath="content/packages/" + identity + ".json")
    return data, report


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("markdown", type=Path)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--write", action="store_true", help="Create the validated package; refuse to overwrite")
    args = parser.parse_args(argv)
    try:
        data, report = convert(args.markdown, args.repo_root)
        if args.write:
            output = safe_path(args.repo_root.resolve(strict=True), report["outputPath"])
            output.parent.mkdir(parents=True, exist_ok=True)
            with output.open("x", encoding="utf-8", newline="\n") as stream:
                stream.write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
        print(json.dumps(dict(valid=True, written=args.write, report=report), ensure_ascii=False, indent=2))
        return 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        print(json.dumps(dict(valid=False, error=str(error)), ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
