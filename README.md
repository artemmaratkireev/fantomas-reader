# Fantomas Reader

Fantomas Reader is a web app for reading the French Fantômas novels with Russian translations, pronunciation guides, and vocabulary practice. The long-term goal is an offline library for the first 32 books, with French, Russian, and English reading support.

## Current status

- Chapters 15 and 16 of Le Pendu de Londres are part of the committed legacy library. Chapter 16 has [18 parts of 22 fragments](docs/chapter-16-partition.md), with French text, pronunciation, Russian translation, English reading notes, and clickable glossary hints.
- Chapters 17, 18, and 19 are authored as editorial Markdown and published through the automated pipeline described in [Current content publication process](docs/current-publication-process.md). As of 2026-11-30, `content/release.json` pins 56 packages: Chapter 17 parts 3–23, Chapter 18 parts 1–15, and Chapter 19 parts 1–20. Chapter 17 parts 1–2 are not listed in the manifest. Check `content/release.json` for the authoritative list.
- A pinned package means the repository checks passed. It does not prove that the production site is deployed; verify deployment in Vercel separately.
- The Words page offers vocabulary exams for individual parts and a 20-question exam for the whole chapter. The chapter exam is available directly from the Words page; no part exam is required.
- Completed exams show which answers were correct and provide the correct translation for mistakes. Attempt history and answer reviews are stored locally in the browser using IndexedDB. Part and chapter results are kept separate. To see the same history after reopening the app, use the same site address and browser profile.
- The current reader interface is in Russian. The long-term multilingual and fully offline goals are not claims about the current web build.

## Preparing the next chapter

Start with the [chapter partition specification](docs/chapter-partition-22-fragments.md). It is the source of truth for deciding how to split a new chapter into Navigator parts. Calculate the number of parts separately for each chapter. Every part, including the last, must contain exactly 22 study fragments. Aim for about 10 French words per fragment, usually 8–12, and preserve the full source text in its original order.

Write each part as Markdown using the [authoring instructions](docs/guidelines/language-content-authoring-v1.md) and the template in `docs/templates/`. Then follow the [current publication process](docs/current-publication-process.md): pushing new `content/editorial/<book>/<chapter>/part-NN.md` files to `main` starts validation, and the workflow itself commits the generated package and its pin in `content/release.json`.

Before submitting a new chapter, verify that it opens from the table of contents, its parts can be navigated in order, and its part and chapter exams open from the Words page.

See also the [library metadata format](docs/library-format.md), [content package format](docs/content-package-format.md), [explicit content selection](docs/content-release-selection.md), and [local statistics documentation](docs/local-statistics.md).

## Local development

From the repository root, using Node.js 24 and npm:

```sh
cd app
npm ci
npm run dev
```

Run the app checks from `app/`:

```sh
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Validate the library and content from the repository root with Python 3.10 or later (the workflow uses 3.12):

```sh
python tools/validate_library.py
python tools/content_selection.py
python -m unittest discover -s tests -p 'test_*.py' -v
```

## Content and rights

Texts, translations, pronunciation guides, and media are prepared in advance. Preserve stable content identifiers and keep user progress separate from library content. Verify the rights to each edition, translation, image, and other asset before publication.
