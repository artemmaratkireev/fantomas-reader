# Fantomas Reader architecture

This document records the initial architecture and distinguishes design goals from the current web implementation. See the [root README](../README.md) for current status and commands.

## System boundaries

`content/` holds source materials, `schemas/` describes source metadata, and `tools/` contains validation and build tools. The application consumes prepared materials. The design goal is to read without AI or a required network connection once a complete package is installed, including on first launch.

## Data

The conceptual hierarchy is book → chapter → paragraph → study fragment. A study part groups consecutive fragments within a chapter. The [chapter partition specification](chapter-partition-22-fragments.md) defines the editorial rules for new chapters.

Keep stable identifiers and align language variants by meaning. The ordinary reader and Navigator should share a content source. Glossary hints should be tied to a particular word or expression in context. Pronunciation has its own language and notation; the interface language does not automatically determine the translation or pronunciation. Do not generate unavailable combinations at runtime.

## Reading modes

Every published chapter has two reading modes. The table of contents (`#books/<bookId>`) shows a chapter title as a link. Activating it expands a group with two links: **Навигатор** and **Скорочтение**. Only chapters listed in the content release are expandable (`publishedChapterIds` in [`releasedContent.ts`](../app/src/lib/releasedContent.ts)); other chapters are plain text.

| Mode | Route | Content source | Component |
| --- | --- | --- | --- |
| Navigator | `#books/<bookId>/chapters/<chapterId>/parts/<n>` (`/chapters/<chapterId>` opens part 1) | Published study packages generated from the editorial Markdown in `content/editorial/` (see [content authoring](content-authoring.md) and [current publication process](current-publication-process.md)) | [`Navigator.tsx`](../app/src/components/Navigator.tsx) |
| Speed reading (Скорочтение) | `#books/<bookId>/chapters/<chapterId>/speed` | The French chapter file in `content/books/<bookId>/chapters/`, served as a build-time JSON asset | [`SpeedReader.tsx`](../app/src/components/SpeedReader.tsx) |

Routing is in [`App.tsx`](../app/src/App.tsx) (`parseHash`, route kinds `navigator` and `speed`). The two modes share only book and chapter identifiers. Speed reading does not use study parts, translations, pronunciation, hints, or exams, so a chapter does not need editorial parts for it.

### Speed-reading data path

1. **Source.** The unmodified French chapter Markdown, for example `content/books/le-pendu-de-londres/chapters/26-justiciere-et-complice.fr.md`. There is no separate speed-reading source; do not edit a copy.
2. **Asset generation.** The Vite plugin [`speed-reading-plugin.ts`](../app/scripts/speed-reading-plugin.ts) holds a list of `{ number, file }` entries. For each entry it removes the first `##` heading, splits the body into paragraphs at blank lines, collapses whitespace inside each paragraph, and emits `speed/chapter<N>.json`: a JSON array of paragraph strings. A scene separator is the paragraph `***`. The plugin serves the same JSON from the dev server and emits it as a build asset. Nothing is committed under `app/public/speed/`.
3. **Registration.** [`speedAssets.ts`](../app/src/lib/speedAssets.ts) maps chapter IDs to asset names in `speedAssets`, for example `'le-pendu-de-londres-ch026': 'chapter26'`, and exposes them through `speedAssetFor`. The speed route in [`App.tsx`](../app/src/App.tsx) renders `SpeedReader` only when the chapter is published and has an entry in this map. A published chapter without an entry shows an empty frame (`data-testid="speed-reading-frame"`); an unpublished chapter shows "Эта глава пока недоступна."
4. **Rendering.** `SpeedReader` fetches `${BASE_URL}speed/<asset>.json` with `cache: 'no-cache'` and validates that it is a non-empty array of non-empty strings. It counts words across paragraphs, paginates by binary search so each page fits the frame without scrolling, and repaginates on resize, font-size change, and web-font load. Pages are word ranges, so a paragraph may continue on the next page (`speed-continuation`). The reading position is kept as a word offset when the font size changes.

### Reader controls

- **Playback** (Пуск / Пауза) highlights the active unit and advances on a timer: by word at 500 ms (`по слову`), by line at 1000 ms (`построчный`), or by half page at 5000 ms (`пол страницы`).
- **Font size** is selectable from 12 to 32 px.
- **Page navigation** uses previous and next buttons and a status line "Страница N из M".
- Mode, font size, and playback state are not persisted.

### Adding speed reading for a chapter

Adding a chapter to speed reading is a small code change, not a content task:

1. Make sure the chapter's French file exists in `content/books/<bookId>/chapters/` and starts with a `##` heading.
2. Add `{ number, file }` to the `chapters` list in `speed-reading-plugin.ts`.
3. Add the chapter ID and `chapter<N>` asset name to `speedAssets` in [`speedAssets.ts`](../app/src/lib/speedAssets.ts).
4. Add a test like [`chapter26-speed-reader.spec.ts`](../app/tests/chapter26-speed-reader.spec.ts) and make sure the chapter is in the content release.

The plugin and `speedAssets` currently cover chapters 18–26 of *Le Pendu de Londres*. Chapter 27 has a source file and published Navigator parts (parts 1–7; part 8 is not yet published) but no speed-reading entry and no chapter reverse exam yet.

### Tests

[`chapter26-speed-reader.spec.ts`](../app/tests/chapter26-speed-reader.spec.ts) checks that the asset reproduces the source body word for word, and that the pages cover the chapter exactly, in order, without overflowing the frame (390×844 viewport). [`toc.spec.ts`](../app/tests/toc.spec.ts) checks that the mode links appear only after a chapter is expanded and that `Скорочтение` opens the `/speed` route.

## Local storage

Keep the shipped library separate from user data. The web app uses SQLite for the library; see [local statistics](local-statistics.md) for reading history and the root README for IndexedDB exam history. Do not commit user data to Git. The initial proposal called for a separate `user.sqlite` for progress and settings; it was a design proposal, not a description of all current storage.

## Technology and extension goals

The web app uses React, TypeScript, and Vite. The initial proposal also included Capacitor for Android and a platform-specific SQLite integration. Keep media local and link it by identifier. Future illustrations and animations should use typed attachments; unknown optional attachments should not block reading. Local content-package import is a future capability.

## Verification goals

The original prototype criteria called for one book and one chapter in three languages, ordinary reading and a Navigator, a local illustration, position restoration, and testing offline on a phone. These are design goals rather than a report of completed acceptance tests.
