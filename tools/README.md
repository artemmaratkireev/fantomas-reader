# Library preparation tools

Run `python tools/validate_library.py` from the repository root to check library metadata and source references. See the [library metadata format](../docs/library-format.md) for the scope of validation and the test command.

`build_library_sqlite.py` builds the SQLite library. Treat generated databases as build output, not as the editable content source. Preparation tools are for developers and editors; the reader should consume prepared materials without running these tools or calling an AI service.

## Content pipeline tools

- `import_editorial_markdown.py`: validates editorial Markdown and converts it to a package.
- `content_packages.py`: semantic validation of packages and shared token and source helpers.
- `content_selection.py`: resolves and validates the `content/release.json` selection.
- `compile_content.py`: compiles the selected content into build output.
- `publish_main_editorial.py`: used by the `main` publication workflow to stage new packages and commit them with their pins.
- `save_editorial_packages.py`, `auto_preview_release.py`, `vercel_preview.py`, `normalize_vercel_token.py`: automation for the feature-branch Preview workflow and Vercel deployment; check their workflows before use.
- `bootstrap_vite.py`: one-time application bootstrap.

See [Current content publication process](../docs/current-publication-process.md) for how these fit together.

Checks for source integrity and glossary coverage are implemented for packages by `content_packages.py` and the importer. Do not assume that the metadata validator `validate_library.py` implements all of them; media-reference checks and book-package generation remain goals from the original project plan.
