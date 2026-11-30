# Reader verification

The baseline table of contents lists all 30 chapters. Chapter 15 opens the Navigator; Words and Statistics are available directly.

- Follow Welcome → Books → Le Pendu de Londres → Chapter 15; verify reading modes, controls, hints, chapter limits and statistics against the existing browser tests.
- Open Chapter 16 from the table of contents. Traverse all parts in order and back; check the first and last controls, French source, pronunciation, translation, explanation and glossary.
- Open Words on a fresh profile, start the Chapter 16 exam before completing any part exam, and check all 20 answers. Open each part's ten-word exam.
- Complete attempts, record answer reviews, reload the same address, and compare the stored results and individual choices. Confirm that chapter, part and Chapter 15 histories remain separate.
- Validate exact source reconstruction, scene breaks and glossary coverage; compare Chapter 15 database rows with the base revision.

## Chapters 17–19 (generated packages)

These chapters are published from packages pinned in `content/release.json` (see [Current content publication process](docs/current-publication-process.md)). After a release, check on the deployed site:

- Open each chapter from the table of contents and traverse its parts in order and back. Compare the number of reachable parts with the pins in `content/release.json` for that chapter (Chapter 17 parts 3–23, Chapter 18 parts 1–15, Chapter 19 parts 1–20 on 2026-11-30; Chapter 17 parts 1–2 come from the legacy library). The first and last part controls must match.
- For the newest part, check the French source, pronunciation, translation, explanation, glossary hints, and that the last fragment ends where the next part begins.
- Open the Words page: confirm each part's ten-word exam, and that a chapter exam is offered only for a chapter whose parts are all published.
- Confirm that part and chapter exam histories stay separate and that earlier chapters' histories are unchanged after the release.

The repository checks do not prove that these steps pass on the deployed site; run them in the Vercel deployment.
