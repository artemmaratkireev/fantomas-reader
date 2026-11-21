# Explicit content selection

This stage resolves package selection only. It does not yet import packages into SQLite, change navigation or exams, deploy the app, or establish production readiness.

`content/release.json` is an explicit selection manifest:

```json
{"schemaVersion":1,"packages":[]}
```

An empty list selects no new packages; it does not mean existing legacy content should be removed. The later importer must preserve the existing published baseline. Unlisted draft packages are ignored, including drafts that are not yet valid.

Each selected entry contains `path` and `sha256`. Paths are relative to `content/` and must use `packages/<bookId>/<chapterId>/part-XX.json`. The pin is the canonical package SHA-256 reported by `tools/content_packages.py`, not a raw-file hash. Changing a translation or another package field invalidates the pin. A pin identifies expected content, not proof that a human approved it.

Run from the repository root:

```sh
python3 tools/content_selection.py
python3 tools/content_selection.py --manifest release.json
python3 -m unittest discover -s tests -p 'test_content_*.py' -v
```

The resolver validates selected packages, checks identities and source references against the catalog, rejects duplicate paths and identities, sorts packages deterministically, and rejects internal gaps or overlapping ranges between selected parts of the same chapter. It reports manifest and package hashes without writing content or application files.

The next importer stage must additionally check the selected range against the existing published prefix, reject replacement of legacy parts unless an explicit migration authorizes it, and determine chapter completeness. A selection that starts at part 3 is not independently proven publishable until the importer verifies parts 1 and 2 and their source boundary. The publication workflow must separately pin the repository revision, run application checks, and enforce production authorization.
