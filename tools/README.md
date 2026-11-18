# Library preparation tools

Run `python tools/validate_library.py` from the repository root to check library metadata and source references. See the [library metadata format](../docs/library-format.md) for the scope of validation and the test command.

`build_library_sqlite.py` builds the SQLite library. Treat generated databases as build output, not as the editable content source. Preparation tools are for developers and editors; the reader should consume prepared materials without running these tools or calling an AI service.

Checks for source integrity, glossary coverage, and media references, and book-package generation, were identified as goals in the original project plan. Do not assume that the metadata validator implements all of these checks.
