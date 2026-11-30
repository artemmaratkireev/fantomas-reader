# Library source materials

`catalog.json` lists the books and their display order. The project owner determines titles and ordering. Do not invent missing books or translations.

Keep book metadata and source materials under `books/`. See the [library metadata format](../docs/library-format.md) for path conventions and validation. For new Navigator chapters, follow the [chapter partition specification](../docs/chapter-partition-22-fragments.md).

## Directories and files

- `books/`: source texts and legacy hand-built Navigator data.
- `editorial/<book-id>/<chapter-id>/part-NN.md`: the editable language source for each part. See [authoring instructions](../docs/guidelines/language-content-authoring-v1.md).
- `packages/<book-id>/<chapter-id>/part-NN.json`: generated packages. The publication workflow creates them from editorial Markdown; do not edit them by hand.
- `release.json`: the manifest that pins generated packages by SHA-256. See [explicit content selection](../docs/content-release-selection.md).
- `reviews/`: review material; not described by the current publication process.

Publication of new parts is described in [Current content publication process](../docs/current-publication-process.md).

Preserve stable identifiers. Align language variants by meaning, not by requiring the same number of sentences. Prepare translations, pronunciation, and media before publication. Preserve source punctuation and spacing and verify the rights to each asset before publishing it.
