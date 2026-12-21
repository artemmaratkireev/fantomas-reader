# Translation speed-reading mode

Every chapter that has a Russian translation gets a third reading mode, **Скорочтение: перевод**, shown in the chapter's mode group right after **Скорочтение** (the original). It uses the same `SpeedReader` component, so pagination, font size and the word, line and half-page modes behave identically.

| Item | Value |
| --- | --- |
| Route | `#books/<bookId>/chapters/<chapterId>/speed-ru` |
| Source file | `content/translations/<bookId>/ru/<NN>-<slug>.ru.md` |
| Asset | `speed/chapter<N>-ru.json` (generated at build time, not committed) |

## Source file format

The first line is a `## ` heading (removed when the asset is built). Paragraphs are separated by blank lines. A scene separator is the paragraph `***`. Keep the paragraph structure of the French chapter.

## Adding the mode for a new chapter

1. Save the translation as `content/translations/le-pendu-de-londres/ru/<NN>-<slug>.ru.md`, using the same slug as the French file.
2. Add `{ number: N, file: '<NN>-<slug>.ru.md' }` to `translations` in [`speed-reading-plugin.ts`](../app/scripts/speed-reading-plugin.ts).
3. Add `'<chapterId>': 'chapter<N>-ru'` to `translationAssets` in [`speedAssets.ts`](../app/src/lib/speedAssets.ts).
4. Add a test like [`chapter27-translation-speed-reader.spec.ts`](../app/tests/chapter27-translation-speed-reader.spec.ts).

The link appears only for chapters with a translation entry. The original speed-reading mode must exist for the chapter as well, because the mode group is shown only for chapters with a Navigator or an original speed-reading asset.

These files are not under `content/editorial/**`, so the editorial publication bot does not process them. Commit them together with the code change, separately from editorial parts.
