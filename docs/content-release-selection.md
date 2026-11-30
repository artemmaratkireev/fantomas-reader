# Explicit content selection

`content/release.json` is the selection manifest that pins which generated packages are part of the release:

```json
{"schemaVersion":1,"packages":[{"path":"packages/<bookId>/<chapterId>/part-XX.json","sha256":"<canonical package SHA-256>"}]}
```

The manifest is no longer empty. As of 2026-11-30 it lists 56 packages for Le Pendu de Londres: Chapter 17 parts 3–23, Chapter 18 parts 1–15, and Chapter 19 parts 1–20. Content that is not listed (the legacy library, including Chapters 15 and 16, and Chapter 17 parts 1–2) is not removed or replaced by the manifest. Unlisted draft packages are ignored, including drafts that are not yet valid.

Each entry contains `path` and `sha256`. Paths are relative to `content/` and must use `packages/<bookId>/<chapterId>/part-XX.json`. The pin is the canonical package SHA-256 reported by `tools/content_packages.py`, not a raw-file hash. Changing a translation or another package field invalidates the pin. A pin identifies expected content, not proof that a human approved it.

Normally nobody edits the manifest by hand: the [publication workflow](current-publication-process.md) appends a pin for each newly generated package in the same bot commit that adds it, and refuses to replace an existing pin.

Run from the repository root:

```sh
python3 tools/content_selection.py
python3 tools/content_selection.py --manifest release.json
python3 -m unittest discover -s tests -p 'test_content_*.py' -v
```

The resolver validates selected packages, checks identities and source references against the catalog, rejects duplicate paths and identities, sorts packages deterministically, and rejects internal gaps or overlapping ranges between selected parts of the same chapter. It reports manifest and package hashes without writing content or application files.

`tools/compile_content.py` consumes the selection and is run by the publication workflow with a temporary output directory. A selection is not production readiness: the workflow runs application checks but does not itself prove a Vercel deployment.
