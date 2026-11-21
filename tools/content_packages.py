"""Validate versioned editorial packages; optionally generate review Markdown."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata


def normalize(text):
    return unicodedata.normalize("NFC", text).lower().replace("’", "'").replace("‘", "'")


def words(text):
    result = []
    index = 0
    def letter(char):
        return unicodedata.category(char)[0] in "LMN"
    while index < len(text):
        if not letter(text[index]):
            index += 1
            continue
        start = index
        index += 1
        while index < len(text):
            if letter(text[index]):
                index += 1
            elif text[index] in "’'-" and index + 1 < len(text) and letter(text[index + 1]):
                index += 2
            else:
                break
        result.append(text[start:index])
    return result


def compact(text):
    return re.sub(r"\s+", " ", text).strip()


def source_body(text):
    lines = text.lstrip("\ufeff").splitlines()
    first = next((i for i, line in enumerate(lines) if line.strip()), None)
    if first is not None and re.match(r"^ {0,3}#{1,6}\s+", lines[first]):
        del lines[first]
    return compact(" ".join(lines))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def object_fields(value, required, optional=()):
    require(isinstance(value, dict), "Expected an object")
    require(set(required) <= value.keys(), "Missing fields: " + ", ".join(sorted(set(required) - value.keys())))
    require(value.keys() <= set(required) | set(optional), "Unknown fields: " + ", ".join(sorted(value.keys() - set(required) - set(optional))))


def text(value, field):
    require(isinstance(value, str) and bool(value.strip()), field + " must be nonempty text")


def integer(value, field, minimum=1):
    require(type(value) is int and value >= minimum, field + " must be an integer >= " + str(minimum))


def read_json(path):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, "Duplicate JSON key: " + key)
            result[key] = value
        return result
    return json.loads(Path(path).read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def validate_package(data, content_root):
    object_fields(data, ("schemaVersion", "bookId", "chapterId", "partNumber", "source", "connectionNotes", "fragments", "glossary", "vocabulary"), ("editorialExceptions",))
    require(type(data["schemaVersion"]) is int and data["schemaVersion"] == 1, "Unsupported schemaVersion")
    for key in ("bookId", "chapterId"):
        require(isinstance(data[key], str) and re.fullmatch(r"[a-z0-9][a-z0-9-]*", data[key]), "Invalid " + key)
    integer(data["partNumber"], "partNumber")
    source = data["source"]
    object_fields(source, ("path", "sha256", "start", "end"))
    path = source["path"]
    text(path, "source.path")
    require(not Path(path).is_absolute() and "\\" not in path and ":" not in path and all(p not in ("", ".", "..") for p in path.split("/")), "Unsafe source.path")
    require(path.startswith("books/" + data["bookId"] + "/") and path.endswith(".md"), "Source must be a Markdown file within its book")
    root = Path(content_root).resolve(strict=True)
    target = (root / path).resolve(strict=True)
    require(target.is_relative_to(root) and target.is_file(), "Source escapes content root or is not a file")
    require(isinstance(source["sha256"], str) and re.fullmatch(r"[0-9a-f]{64}", source["sha256"]), "Invalid source.sha256")
    raw = target.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == source["sha256"], "Source hash mismatch")
    body = source_body(raw.decode("utf-8"))
    integer(source["start"], "source.start", 0)
    integer(source["end"], "source.end", 1)
    begin, end = source["start"], source["end"]
    require(0 <= begin < end <= len(body), "Invalid source range")
    require((begin == 0 or body[begin - 1].isspace()) and (end == len(body) or body[end].isspace()), "Source range must end at text-unit boundaries")
    notes = data["connectionNotes"]
    require(isinstance(notes, list) and bool(notes), "connectionNotes must be a nonempty array")
    for note in notes:
        text(note, "connectionNotes entry")
    exceptions = data.get("editorialExceptions", [])
    require(isinstance(exceptions, list), "editorialExceptions must be an array")
    justified = set()
    for entry in exceptions:
        object_fields(entry, ("fragmentIndex", "kind", "reason"))
        integer(entry["fragmentIndex"], "exception.fragmentIndex")
        require(entry["fragmentIndex"] <= 22 and entry["kind"] in ("length", "source-ambiguity"), "Invalid editorial exception")
        text(entry["reason"], "exception.reason")
        if entry["kind"] == "length":
            justified.add(entry["fragmentIndex"])
    fragments = data["fragments"]
    require(isinstance(fragments, list) and len(fragments) == 22, "Expected exactly 22 fragments")
    rebuilt, tokens, warnings = [], [], []
    for index, fragment in enumerate(fragments, 1):
        object_fields(fragment, ("index", "original", "pronunciation", "translation", "explanation", "sceneBreakBefore"))
        require(type(fragment["index"]) is int and fragment["index"] == index, "Fragment indexes must be 1..22")
        for key in ("original", "pronunciation", "translation", "explanation"):
            text(fragment[key], "fragment " + str(index) + "." + key)
        require(type(fragment["sceneBreakBefore"]) is bool, "sceneBreakBefore must be boolean")
        require("***" not in fragment["original"], "Use sceneBreakBefore for scene separators")
        require("\u0301" in fragment["pronunciation"] , "Missing pronunciation stress in fragment " + str(index))
        count = len(words(fragment["original"]))
        require(count > 0, "A fragment must contain source words")
        if count > 12:
            warnings.append("Review fragment " + str(index) + ": " + str(count) + " words")
        require(count <= 15 or index in justified, "Fragment " + str(index) + " exceeds 15 words without a length exception")
        if fragment["sceneBreakBefore"]:
            rebuilt.append("***")
        rebuilt.append(fragment["original"])
        tokens.extend(normalize(w) for w in words(fragment["original"]))
    require(compact(" ".join(rebuilt)) == body[begin:end], "Fragments do not match the exact source range")
    glossary = data["glossary"]
    require(isinstance(glossary, dict), "glossary must be an object")
    require(set(glossary) == set(tokens), "Glossary coverage mismatch; missing=" + repr(sorted(set(tokens) - set(glossary))) + "; extra=" + repr(sorted(set(glossary) - set(tokens))))
    for token, entry in glossary.items():
        require(token == normalize(token), "Noncanonical glossary key: " + token)
        require(isinstance(entry, list) and len(entry) == 2, "Glossary entry must be [pronunciation, meaning]: " + token)
        for value in entry:
            text(value, "glossary " + token)
        require("\u0301" in entry[0], "Missing pronunciation stress for " + token)
    vocabulary = data["vocabulary"]
    require(isinstance(vocabulary, list) and len(vocabulary) == 10, "Expected exactly ten vocabulary entries")
    originals, prompts, translations = set(), set(), []
    token_text = " " + " ".join(tokens) + " "
    for entry in vocabulary:
        object_fields(entry, ("original", "pronunciation", "translation", "reverseAnswer"), ("reversePrompt",))
        for key, value in entry.items():
            text(value, "vocabulary." + key)
        original = " ".join(normalize(w) for w in words(entry["original"]))
        answer = normalize(entry["reverseAnswer"])
        require(original and " " + original + " " in token_text, "Vocabulary original not found in source: " + entry["original"])
        require(original not in originals, "Duplicate vocabulary original: " + original)
        originals.add(original)
        require(len(words(entry["reverseAnswer"])) == 1 and normalize(words(entry["reverseAnswer"])[0]) == answer and answer in original.split(), "reverseAnswer must be one source-form token from original")
        require("\u0301" in entry["pronunciation"], "Missing vocabulary pronunciation stress")
        prompt = compact(normalize(entry.get("reversePrompt", entry["translation"])))
        require(prompt not in prompts, "Ambiguous reverse prompt; provide distinct reversePrompt values")
        prompts.add(prompt)
        translations.append(compact(normalize(entry["translation"])))
    require(all(sum(a not in b and b not in a for b in set(translations)) >= 2 for a in translations), "Insufficient unambiguous forward-exam alternatives")
    return {"bookId": data["bookId"], "chapterId": data["chapterId"], "partNumber": data["partNumber"], "fragmentCount": 22, "wordCount": len(tokens), "glossaryCount": len(glossary), "sourceSha256": source["sha256"], "packageSha256": package_digest(data), "warnings": warnings}


def package_digest(data):
    encoded = json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def render_review(data, report=None):
    lines = ["# Content review: " + data["chapterId"] + " / part " + str(data["partNumber"]), "", "Generated from the canonical JSON package. Edit the package and regenerate; this document is not an approval record.", "", "Package SHA-256: " + package_digest(data), "Source: " + data["source"]["path"], "SHA-256: " + data["source"]["sha256"], "Source range: " + str(data["source"]["start"]) + ":" + str(data["source"]["end"]), "", "## Connection notes", ""]
    lines.extend("- " + note for note in data["connectionNotes"])
    for fragment in data["fragments"]:
        lines += ["", "## Fragment " + str(fragment["index"]), ""]
        if fragment["sceneBreakBefore"]:
            lines += ["Scene break before this fragment.", ""]
        for key in ("original", "pronunciation", "translation", "explanation"):
            value = fragment[key]
            fence = "`" * max(3, 1 + max((len(m.group()) for m in re.finditer(r"`+", value)), default=0))
            lines += [key.capitalize() + ":", "", fence + "text", value, fence, ""]
    lines += ["## Exam vocabulary", ""]
    for index, entry in enumerate(data["vocabulary"], 1):
        lines += ["### " + str(index) + ". " + entry["original"], "", "- Pronunciation: " + entry["pronunciation"], "- Translation: " + entry["translation"], "- Reverse prompt: " + entry.get("reversePrompt", entry["translation"]), "- Expected reverse answer: " + entry["reverseAnswer"], ""]
    lines += ["## Glossary", ""]
    lines.extend("- `" + key + "`: " + value[0] + " — " + value[1] for key, value in sorted(data["glossary"].items()))
    lines += ["", "## Editorial exceptions", "", json.dumps(data.get("editorialExceptions", []), ensure_ascii=False, indent=2), ""]
    lines += ["## Validation report", "", json.dumps(report, ensure_ascii=False, indent=2) if report is not None else "Validation is not implied by this view. Check the validator report for this package hash.", ""]
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("packages", nargs="+", type=Path)
    parser.add_argument("--content-root", type=Path, default=Path(__file__).resolve().parents[1] / "content")
    parser.add_argument("--review-dir", type=Path)
    args = parser.parse_intermixed_args()
    valid, reports, errors, identities = [], [], [], set()
    for path in args.packages:
        try:
            data = read_json(path)
            report = validate_package(data, args.content_root)
            identity = (data["bookId"], data["chapterId"], data["partNumber"])
            require(identity not in identities, "Duplicate package identity")
            identities.add(identity)
            valid.append((path, data))
            reports.append({"package": str(path), **report})
        except (OSError, ValueError, TypeError, KeyError) as error:
            errors.append({"package": str(path), "error": str(error)})
    print(json.dumps({"valid": not errors, "packages": reports, "errors": errors}, ensure_ascii=False, indent=2))
    if errors:
        return 1
    if args.review_dir:
        args.review_dir.mkdir(parents=True, exist_ok=True)
        for (path, data), report in zip(valid, reports):
            name = data["bookId"] + "--" + data["chapterId"] + "--" + str(data["partNumber"]) + ".md"
            (args.review_dir / name).write_text(render_review(data, report), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
