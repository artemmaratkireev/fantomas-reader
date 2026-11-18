# Content schemas

This directory contains JSON Schema definitions for the version 1 catalog and book manifests. See the [library metadata format](../docs/library-format.md) for path conventions and the distinction between the Python metadata checker and full JSON Schema validation.

Source JSON schemas describe editable library materials; SQLite schemas describe application storage. These are separate concerns. Coverage for chapters, study fragments, glossary hints, attachments, and package manifests should not be inferred from the presence of the catalog and book schemas.
