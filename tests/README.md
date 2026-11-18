# Project tests

From the repository root, run the Python library checks:

```sh
python tools/validate_library.py
python -m unittest discover -s tests -p 'test_*.py' -v
```

For browser tests, see [the app README](../app/README.md). When reviewing reader changes, check navigation from the catalog to the table of contents and into the Navigator, frame order and controls, and autoplay behavior when a glossary hint is open or the tab is hidden. Check that library updates do not discard user data.

The original test plan also called for testing a first launch in airplane mode after installing a full content package, independent interface and reading languages, offline illustrations, and reading position restoration after restarting. These are goals, not a claim that all are currently implemented or covered by automated tests. Browser tests do not replace testing an installed Android app.
