# Content package format v1

This is the validation and editorial-review foundation of the [authoring process](content-authoring.md). Runtime import and release selection are implemented (`tools/compile_content.py`, `tools/content_selection.py`); see [Current content publication process](current-publication-process.md). Saving a package by hand does not publish it, and normal packages are generated from editorial Markdown by the publication workflow rather than written manually.

## Contract

Packages live under `content/packages/<bookId>/<chapterId>/part-XX.json`. The [JSON Schema](../schemas/content-package.schema.json) describes structural editing; `tools/content_packages.py` performs semantic validation using Python 3.10+ and the standard library.

Required fields are `schemaVersion` (integer 1), stable `bookId` and `chapterId`, positive `partNumber`, `source`, `connectionNotes`, `fragments`, `glossary`, and `vocabulary`. Unknown fields and duplicate JSON keys are rejected. `editorialExceptions` is optional.

Each package has 22 fragments with original, pronunciation, translation, explanation, and scene markers; a complete token glossary; and ten exam entries with `original`, `pronunciation`, `translation`, and explicit `reverseAnswer`. Optional `reversePrompt` distinguishes contextual prompts. Reverse answers are single source-form tokens. Pronunciation contains combining acute U+0301. Fragments over 12 words receive review warnings; over 15 require a reason in a `length` editorial exception.

## Source identity and offsets

`source.path` is relative to `content/`, under `books/<bookId>/`, and identifies a Markdown file. Traversal, absolute paths, and escaping symlinks are rejected. `source.sha256` hashes the original file bytes.

`source.start` and `source.end` are zero-based Unicode character offsets selecting a half-open range of `source_body(text)`. That helper strips an initial BOM, removes the first nonempty line only when it is an ATX heading, collapses whitespace, and trims. It preserves source punctuation and scene markers. These are not UTF-8 byte offsets. Use the shared helper, not a separate normalization algorithm.

Joining originals and inserting `***` before fragments with `sceneBreakBefore` must reproduce the selected range exactly after whitespace normalization. Scene markers never occupy study slots. Cross-package continuity and chapter completeness remain responsibilities of the release importer; individual validation does not prove them.

## Validation and review

From the repository root, with actual IDs replacing the uppercase placeholders:

```sh
python3 tools/content_packages.py content/packages/BOOK/CHAPTER/part-XX.json
python3 tools/content_packages.py content/packages/BOOK/CHAPTER/part-XX.json --review-dir build/content-review
python3 -m unittest discover -s tests -p 'test_content_packages.py' -v
```

Multiple explicit package paths are supported. Duplicate identities are rejected. The command emits a JSON report and exits nonzero on failure. No review documents are generated when any input fails validation.

The generated review includes all reading layers, notes, hints, exam prompts and expected answers, exceptions, and available validation results. Edit the Markdown source and regenerate the package and review rather than maintaining several independently edited copies.

Reports and reviews include the package SHA-256: SHA-256 of UTF-8 JSON with sorted keys, unescaped Unicode, and compact separators. This changes when educational content changes even if the source-file hash is unchanged. It is not a commit hash or an approval record. The handoff must also identify the repository commit and the user's approval of that package revision. Local validation does not imply a successful full application build, CI run, or deployment.
