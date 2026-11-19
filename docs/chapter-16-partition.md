# Chapter 16 partition: La nuit tous les chats sont gris

The French chapter manuscript contains 3,947 words, excluding the heading and three `***` scene separators. The [partition specification](chapter-partition-22-fragments.md) counts an elided or hyphenated form as one word. Dividing by 220 gives 17.94 parts. At 17 parts the mean would be 10.55 words per fragment; at 18 it is 9.97; at 19 it would be 9.44. Eighteen fits both the ten-word target and the shifts between narration and short exchanges, without leaving a partial last part.

## Final boundaries

- **Structure:** 18 parts of exactly 22 nonempty fragments, or 396 fragments in total. Part lengths range from 207 to 226 French words. The last part contains 221.
- **Distribution:** 309 fragments (78%) contain 8–12 words. The shortest has 4 and the longest 15. None requires an over-15-word exception.
- **Short exchanges:** Part 8, fragment 16 keeps the complete question “Il va donc pleuvoir ?” apart from the sailor's reply. Similarly, “La vaste nef était déserte.” stands alone in Part 2 as Beaumôme surveys the church.
- **Longer units:** The 15-word fragment in Part 13 beginning “Soudain, définitivement trempés” keeps the passengers, the clause identifying them, and their decision to take shelter together. The longer lines in Parts 17 and 18 retain Beaumôme's conversational qualifications. Reading notes explain sentence continuations across part boundaries.
- **Scene changes:** The three separators appear before 1.09 (Nini's departure), 5.15 (the first-class direction), and 17.18 (the return to London). The separators are flags, not study fragments.

## Reproducing the checks

Run `python tools/build_library_sqlite.py` from the repository root after changing the chapter JSON. The builder reconstructs the entire chapter, including punctuation and scene separators, and compares it with the manuscript after normalizing whitespace. It requires a glossary hint for every clickable word.

Run `python -m unittest discover -s tests -v` to check the source and packaged database. From `app/`, run `npm run test:e2e` to exercise the production build, or `READER_PREVIEW_URL=https://your-preview.example npm run test:e2e` to run the same tests against an existing preview. The Chapter 16 browser tests use isolated browser profiles, retain the profile across each reload, and compare the saved answer-by-answer review to the one shown immediately after submission.
