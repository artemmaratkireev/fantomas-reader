# Fantomas Reader

Fantomas Reader is a web app for reading the French Fantômas novels with Russian translations, pronunciation guides, and vocabulary practice. The long-term goal is an offline library for the first 32 books, with French, Russian, and English reading support.

## Current status

- Chapters 15 and 16 of Le Pendu de Londres are available in the Navigator. Chapter 16 has [18 parts of 22 fragments](docs/chapter-16-partition.md), with French text, pronunciation, Russian translation, English reading notes, and clickable glossary hints.
- The Words page offers vocabulary exams for individual parts and a 20-question exam for the whole chapter. The chapter exam is available directly from the Words page; no part exam is required.
- Completed exams show which answers were correct and provide the correct translation for mistakes. Attempt history and answer reviews are stored locally in the browser using IndexedDB. Part and chapter results are kept separate. To see the same history after reopening the app, use the same site address and browser profile.
- The current reader interface is in Russian. The long-term multilingual and fully offline goals are not claims about the current web build.

## Preparing the next chapter

Start with the [chapter partition specification](docs/chapter-partition-22-fragments.md). It is the source of truth for deciding how to split a new chapter into Navigator parts. Calculate the number of parts separately for each chapter. Every part, including the last, must contain exactly 22 study fragments. Aim for about 10 French words per fragment, usually 8–12, and preserve the full source text in its original order.

Use Chapter 15 as a reference for how the Navigator, part vocabulary, and exams fit together, not as a template for the number of parts. Keep the French original, pronunciation, Russian translation, and contextual explanation aligned for each fragment. Before submitting a new chapter, verify that it opens from the table of contents, its parts can be navigated in order, and its part and chapter exams open from the Words page.

See also the [library metadata format](docs/library-format.md) and [local statistics documentation](docs/local-statistics.md).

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

Validate the library from the repository root with Python 3.10 or later:

```sh
python tools/validate_library.py
python -m unittest discover -s tests -p 'test_*.py' -v
```

## Content and rights

Texts, translations, pronunciation guides, and media are prepared in advance. Preserve stable content identifiers and keep user progress separate from library content. Verify the rights to each edition, translation, image, and other asset before publication.
