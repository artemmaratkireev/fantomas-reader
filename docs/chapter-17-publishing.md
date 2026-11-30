# Publishing the next part of Chapter 17 (archived)

Status: historical. This page described the original manual procedure for adding the first hand-built Chapter 17 parts to `content/books/le-pendu-de-londres/navigator/ch017/`. It no longer applies to new parts.

As of 2026-11-30, `content/release.json` pins Chapter 17 parts 3–23 as generated packages, and Chapters 18 and 19 are published the same way. Add new parts as editorial Markdown and follow [Current content publication process](current-publication-process.md). Do not edit `navigator/ch017/` files, `glossary.json`, `meta.json`, or `app/public/library.sqlite` by hand to add a part.

The legacy checks for the committed database still run in the publication workflow (`python3 tools/build_library_sqlite.py` followed by a clean `git diff` of `app/public/library.sqlite`), together with the Python tests, lint, and Playwright suite. The commands remain useful for local verification:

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
