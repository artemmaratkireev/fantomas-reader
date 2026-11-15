# Library metadata v1

`content/catalog.json` lists books in display order. Manifest paths are relative
 to `content/`; text and image paths are relative to the book manifest directory.
Only local files are allowed: no absolute paths, URLs, backslashes or `..`.
Book and chapter identifiers are globally unique and must remain stable.
Chapter numbers are contiguous from 1 and determine ordering, not identity.
`availableTextLanguages` lists text languages available for every chapter.
Only French is registered; UI language, translations and pronunciation are separate.

`chapterTitleSource: first-markdown-heading` means the title is read from the
first ATX heading in each language's Markdown, with the hash marker removed.
Do not duplicate its chapter number. Titles are not guessed from filenames.
The title loader and reader UI are not implemented yet.
Images use optional `attachments` with `type: image` and a local `path`.
The checker verifies existence, not image decoding. No source text is changed.

## Checks (Python 3.10+, standard library)

```sh
python tools/validate_library.py
python -m unittest discover -s tests -p 'test_*.py' -v
```

The script checks basic metadata, links, headings and identifiers. It is not a
JSON Schema validator and does not reject all unknown properties. Formal schemas
are in `schemas/` (draft 2020-12). Schema-validator dependencies and CI are deferred.
Tests use temporary fixtures. Run the first command in a full checkout to check
the actual library. SQLite, progress and learning fragments remain unimplemented.
