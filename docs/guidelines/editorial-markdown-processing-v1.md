# Editorial Markdown Processing v1

The editable language source is `content/editorial/<book-id>/<chapter-id>/part-NN.md`.
Use `docs/templates/language-content-v1.md` and `docs/guidelines/language-content-authoring-v1.md`.
The application consumes validated JSON packages generated from the Markdown. Pushing new editorial Markdown to `main` starts the automated pipeline in [Current content publication process](../current-publication-process.md), which generates the package and pins it in `content/release.json`.

## Validate Without Writing

From the repository root:

```sh
python3 tools/import_editorial_markdown.py content/editorial/le-pendu-de-londres/le-pendu-de-londres-ch017/part-07.md
```

The default mode writes no files. It validates ordered headings, required fields, numbering, source text, boundary quotations, glossary coverage, exams, and editorial exceptions. It delegates package validation to `tools/content_packages.py`.
The report includes the exact Markdown SHA-256, source SHA-256, computed source range, canonical package SHA-256, warnings, and proposed output path.
Linguistic field text is preserved; only source matching uses whitespace compaction and glossary keys use the existing token normalization.

## Generate a Package Manually

The publication workflow does this automatically for new parts. For local debugging only:

```sh
python3 tools/import_editorial_markdown.py content/editorial/le-pendu-de-londres/le-pendu-de-londres-ch017/part-07.md --write
```

This creates `content/packages/<book-id>/<chapter-id>/part-NN.json` only after validation and refuses to overwrite an existing file.
The command does not commit, change `content/release.json`, edit source text, or publish content. Do not commit manually generated packages for normal additions: the workflow regenerates them and refuses to publish a part whose package already exists. Do not edit generated language fields independently of the Markdown.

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

Tests include isolated synthetic documents, CLI no-write/no-overwrite behavior, path safety, source continuity, invalid inputs, and conversion of committed editorial Markdown without writes.

Publication of new parts is performed by the workflow `Publish main editorial Markdown`: it accepts a commit only when every changed file is a new or modified `content/editorial/.../part-NN.md`, runs the repository and browser checks, and commits the package and pin itself. Corrections to already published parts are rejected. Preview verification and production deployment are separate steps; see [Current content publication process](../current-publication-process.md).
