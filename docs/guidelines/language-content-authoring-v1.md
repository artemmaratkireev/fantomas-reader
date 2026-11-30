# Language Markdown Authoring Instructions — Version 1

## Purpose

This format is intended for a French-language specialist without programming skills. The author prepares Markdown only: original text, pronunciation, translation, explanations, all word hints, and exam vocabulary. The author does not prepare JSON, program code, checksums, or numeric source offsets.

The template headings and instructions are in English. This does not change the learning content: the original and exam answers remain in French; translations, explanations, contextual hints, and reverse exam prompts remain in Russian; pronunciation uses the agreed Cyrillic notation.

The Markdown processor is implemented (`tools/import_editorial_markdown.py`) and is used by the automated publication pipeline; see [Current content publication process](../current-publication-process.md). Parts of Chapters 17, 18, and 19 have been published this way. The template is `docs/templates/language-content-v1.md`.

## General Formatting Rules

1. Replace every square-bracketed placeholder and remove instructional placeholders. Preserve all section and field headings exactly, including their `##`, `###`, and `####` levels.
2. Write each field as ordinary text in a separate paragraph below its heading. Multiple paragraphs are allowed in explanations and contextual meanings. Do not replace fields with tables, JSON, or code blocks.
3. Do not invent or add French source words to simplify a translation or meet a length target.
4. Copy book and chapter IDs from the task. Choosing these identifiers is a technical responsibility, not a linguistic one.
5. Do not include boundary quotations or other reference information in the study fragments or glossary.
6. Clearly record incomplete material and unresolved questions under "Questions for Approval". An approved version must contain no placeholders or unresolved questions.

## Study Fragments

- Include exactly 22 blocks numbered 1–22, in source order.
- Aim for approximately 10 French words per fragment, usually 8–12. Natural semantic boundaries take priority over mechanically equal lengths.
- Short, complete dialogue lines are allowed. Review fragments longer than 12 words and add an editorial entry for retained length deviations. Fragments longer than 15 words require a separate justification and approval.
- Preserve French punctuation, capitalization, and spelling. Differences only in whitespace and line breaks between fragments are allowed. Joining the originals must reproduce one continuous passage from the source.
- If a part or fragment ends within a sentence, explain the continuation without completing or rewriting the original.
- "Scene Break Before This Fragment" must contain only "Yes" or "No". "Yes" means that a source separator `***` occurs immediately before this fragment. Do not include the separator in "Original" or count it as a fragment.
- Use the agreed approximate Cyrillic pronunciation system: guiding stress marks with ◌́ and nasal vowels with ◌̃. This is a learning aid, not IPA and not a claim that French has Russian-style lexical stress.
- Explain difficulties specific to the passage: grammar, expressions, literary tenses, references, and continuations.
- The validator does not enforce part-length balance. Check that the part is close to the 176–264 word range implied by the [partition specification](../chapter-partition-22-fragments.md) before submitting it.
- For the last part of a chapter, the "Start of the Next Part" boundary field is `End of chapter`.

## Complete Hint Glossary

Create as many "Hint N" blocks as needed, numbered consecutively from 1. This section is not limited to 10 entries: it covers every distinct word across all 22 fragments.

Include:
- Content words and function words, articles, pronouns, and prepositions.
- Names, titles, abbreviations, and numbers when they occur in the original.
- Every distinct inflected form, not merely dictionary headwords.

Forms with an internal apostrophe or hyphen count as one word: `l’appareil`, `s’efforçant`, `lisez-moi`, `a-t-il`. A space separates words: `Mme Davis` needs two hints. Do not create separate entries for punctuation. If a word boundary is unclear, flag the question for review rather than guessing.

Describe a repeated word once. Differences only in capitalization or curly versus straight apostrophes do not require separate entries; diacritics and hyphens are significant. Preserve one form that actually occurs in the source; the processor will perform technical normalization.

If a form has several meanings within this part, include the applicable meanings in one hint, with brief examples or fragment numbers. Do not create duplicate entries for the same form. For a fixed expression, explain its contextual meaning in the hints for its component words; do not use a phrase-level hint instead of covering the individual words.

## Exams

- Include exactly 10 blocks numbered 1–10.
- Select 10 different meaningful vocabulary words from the current part.
- In version 1, use one word for "French Form" and one word for "Reverse Exam Answer". They must be identical and preserve the source form. Do not use a multiword expression as an exam answer.
- Do not add an article to an answer unless it is part of the original token itself. Prefer words that are convenient to answer without an article.
- For the forward exam, provide distinct translations with non-overlapping meanings, suitable for multiple-choice questions. Do not manually write distractors: generating them is a technical task.
- Write a separate Russian prompt for the reverse exam. Where necessary, specify gender, number, or grammatical form so that the learner can recover the exact form used in the text.
- Do not include the French answer in the Russian prompt.
- Keep each exam word's pronunciation and meaning consistent with its complete glossary hint.
- Presentation order, grading, and attempt persistence belong to the application, not to the language material.

## Editorial Exceptions and Questions

If there are no exceptions, leave "None" below the relevant heading. Otherwise replace it with blocks in the following format:

### Exception 1

#### Fragment

13

#### Type

Length

#### Justification

[Explain in Russian why this boundary was retained and why an alternative split would be worse.]

Allowed types: "Length" and "Source Ambiguity". The latter records a retained source peculiarity or ambiguity; it does not authorize silently correcting the original.

Under "Questions for Approval", leave "None" if there are no questions, or describe outstanding questions in Russian using ordinary text. Do not present an unresolved question as an approved exception.

## Author's Pre-Handoff Checklist

- All 22 fragments are complete, consecutive, and do not duplicate the previous part.
- Each fragment has pronunciation, translation, and an explanation.
- The complete glossary covers every distinct form, not just the 10 exam words.
- All 10 exam words occur in the original and have explicit reverse answers.
- Prompts do not reveal the answer or introduce avoidable ambiguity.
- Source peculiarities, length deviations, and connections between parts are recorded explicitly.
- Placeholders have been removed, questions resolved, and the material is ready for linguistic approval.

The author is not required to calculate checksums, character offsets, or the complete token inventory manually. Technical validation should identify missing data and produce understandable feedback.

## Boundary Between Workflow Stages

1. Prepare all language material using the template.
2. Obtain the user's approval of the exact Markdown version.
3. Push only the new `part-NN.md` file(s) to `main` in a commit that changes nothing else. The publication workflow converts the file to JSON, validates the source, glossary, exams, and schema, runs the application checks, and commits the package and its pin in `content/release.json` itself. If data is missing, the run stops; return feedback to the author without inventing content.
4. Confirm the publication by finding the bot commit `Publish validated editorial content` whose body names your source commit, before pushing anything else to `main`.
5. Verify Preview/production separately in Vercel and obtain acceptance.

Markdown is the editable language source. JSON is a derived package: corrections must first be made in Markdown and approved. A correction pushed before the bot has published the part is picked up by the next run; a correction to an already published part is rejected by the pipeline and needs a separate reviewed migration. Previously published parts are not automatically reformatted.
