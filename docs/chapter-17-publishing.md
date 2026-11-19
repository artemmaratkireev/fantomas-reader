# Publishing the next part of Chapter 17

When Part 2 is ready, add `content/books/le-pendu-de-londres/navigator/ch017/parts/part-02.json` with its next 22 fragments and connection notes. Continue immediately after Part 1 in the French manuscript and preserve punctuation and scene breaks. Add the new clickable tokens to `glossary.json`, then set `partCount` to `2` in `meta.json`. The count is the number of published parts, not the planned total. Do not add placeholders.

Keep `inProgress: true` while the published fragments cover only the opening. Remove it or set it to `false` when the chapter is complete: the builder will then require a full manuscript match again. Update the Chapter 17 Python and browser tests to assert the new published range and that the next unpublished part is unavailable.

From the repository root, regenerate and commit `app/public/library.sqlite` along with the JSON changes, and run:

```sh
python3 tools/build_library_sqlite.py
python3 tools/validate_library.py
python3 -m unittest discover -s tests -p 'test_*.py' -v
cd app
npm ci
npm run lint
npx playwright install chromium
npm run test:e2e
```

The Playwright suite builds and serves the production reader before testing.
