# Editorial Markdown Processing v1

The editable language source is `content/editorial/<book-id>/<chapter-id>/part-NN.md`.
Use `docs/templates/language-content-v1.md` and `docs/guidelines/language-content-authoring-v1.md`.
The application continues to consume validated JSON packages. Adding Markdown does not select content for publication.

## Validate Without Writing

From the repository root:

```sh
python3 tools/import_editorial_markdown.py content/editorial/le-pendu-de-londres/le-pendu-de-londres-ch017/part-07.md
```

The default mode writes no files. It validates ordered headings, required fields, numbering, source text, boundary quotations, glossary coverage, exams, and editorial exceptions. It delegates package validation to `tools/content_packages.py`.
The report includes the exact Markdown SHA-256, source SHA-256, computed source range, canonical package SHA-256, warnings, and proposed output path.
Linguistic field text is preserved; only source matching uses whitespace compaction and glossary keys use the existing token normalization.

## Generate a Package Explicitly

After approving the Markdown revision:

```sh
python3 tools/import_editorial_markdown.py content/editorial/le-pendu-de-londres/le-pendu-de-londres-ch017/part-07.md --write
```

This creates `content/packages/<book-id>/<chapter-id>/part-NN.json` only after validation and refuses to overwrite an existing file.
The command does not commit, change `content/release.json`, edit source text, or publish content. Review the diff and commit the package separately. Do not edit generated language fields independently of the Markdown.

## Strict v1 Contract

- Keep the exact template heading names, order, and numbering.
- Field values are plain paragraphs; code fences and standalone bracketed placeholder lines are rejected.
- All questions must be resolved: `Questions for Approval` must be `None`.
- Glossary forms must be exact single tokens present in the original. Normalized duplicates are rejected.
- Each exam answer must equal its French form and be one exact source token; its pronunciation must match its glossary hint.
- For noninitial parts, a valid preceding canonical JSON package using the same source is required. Importing directly after legacy-only parts is not supported by v1; do not guess offsets.
- Source text must continue immediately after that package; first parts must begin at the source start.
- Opening and closing quotes must match the first and last fragments; adjacent quotes must match the source. An inter-part scene separator is handled through the fragment scene-break field, not a study slot.
- Editorial exceptions record source peculiarities; they never authorize rewriting the original.
- Parsing or validation failures return a nonzero exit code without creating a package. API services and new Python dependencies are not required.

## Tests and Publication

```sh
python3 -m unittest discover -s tests -p 'test_editorial_markdown.py' -v
python3 -m unittest discover -s tests -p 'test_*.py' -v
```

Existing CI already discovers `test_*.py`. Tests include isolated synthetic documents, CLI no-write/no-overwrite behavior, path safety, source continuity, invalid inputs, and conversion of committed editorial Markdown without writes.
Commit importer code and tests separately from a generated content package. After the package commit passes CI, select it in `content/release.json` in a separate approved commit, then verify Preview and obtain acceptance.
