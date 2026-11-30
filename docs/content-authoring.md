# Content Authoring and Editorial Approval

Status: Process specification, partly implemented. The package format, Markdown importer, validators, and an automated publication workflow now exist; see [Current content publication process](current-publication-process.md) for what the repository actually does on `main`. Sections below that describe approval gates beyond that behavior remain process requirements, not automation.

Companion document: [Content Publication Workflow](content-publication-workflow.md).

## 1. Purpose and scope

Separate the creation and approval of educational content from application development and publication. Adding a normal study part should be a data operation, not a feature-development task.

Content work includes chapter partitioning, French source fragments, approximate pronunciation, Russian translation, contextual explanations, connection notes, glossary hints, and exam vocabulary.

Content work excludes React changes, UI design, grading-engine changes, database migrations, CI configuration, and Vercel configuration. Those belong to separately approved technical tasks.

## 2. Responsibilities

- The user chooses the source and requested scope, reviews the educational material, requests corrections, and approves a specific revision.
- The content author prepares the part and readable review document, follows the editorial rules, and reports unresolved issues.
- Validators check objective constraints and report errors. They do not silently rewrite translations or decide literary meaning.
- The publication pipeline consumes the approved revision without creating or changing its educational content.

## 3. Editorial sequence

1. Receive the authoritative source and a task such as: prepare chapter 17, parts 5 and 6, without publication.
2. Confirm the source revision and the previously approved boundaries.
3. For a new chapter, prepare and review a whole-chapter partition plan before authoring individual parts.
4. Prepare the requested parts, including pronunciation, translation, explanations, hints, and exam words.
5. Run available content validation and generate a readable review document from the structured package.
6. Deliver the material, review document, validation results, and any exceptions to the user. Clearly distinguish checks that ran from checks merely proposed.
7. Apply editorial corrections until the user approves a specific revision. Content changes after approval require renewed editorial approval.
8. Store the approved Markdown in the repository and hand its exact commit and scope to the publication workflow. On `main`, pushing new editorial Markdown is itself what triggers package generation and pinning, so that push is the point of approval; it is not a production deployment, which is verified separately in Vercel.

## 4. Partitioning and source integrity

The [chapter partition specification](chapter-partition-22-fragments.md) remains authoritative for editorial partitioning. This document does not replace its rules or automatically repartition existing material.

- Determine the number of parts separately for each chapter. Do not reuse another chapter's total.
- Every part, including the final part, contains exactly 22 nonempty study fragments.
- Aim for approximately ten French words per fragment and prefer natural semantic and grammatical boundaries. Apply the existing review and justification rules for length exceptions.
- Keep parts of comparable length; automated validation does not check this.
- Preserve source order, wording, punctuation, capitalization, and scene separators. Joining the fragments must reproduce the source; only permitted spacing differences may be normalized for comparison.
- Scene separators are structural markers, not extra study fragments.
- Preserve approved published boundaries and stable identifiers unless the user separately approves a revision.
- Distinguish the planned chapter total from the set of approved or published parts. A chapter plan is not a declaration that every planned part is available.

## 5. One canonical package per part

The storage format is a versioned JSON package at `content/packages/<bookId>/<chapterId>/part-XX.json`, generated from the editorial Markdown `content/editorial/<bookId>/<chapterId>/part-XX.md`. See [content package format](content-package-format.md) for the schema and validation.

The package carries the following information:

| Section | Required information |
| --- | --- |
| Identity and provenance | Schema version, stable book and chapter IDs, part number, source revision or hash, and the covered source range. |
| Fragments | Ordered indexes, French original, approximate pronunciation, Russian translation, contextual explanation, and scene-break markers. |
| Connection notes | Context from the preceding part, explanation of a continued sentence where needed, and relevant transitions. |
| Glossary hints | Normalized lookup tokens, pronunciation, and contextual meanings covering every clickable word. |
| Exam vocabulary | Exactly ten selected entries, source forms, pronunciation, display translations, and explicit reverse-exam expected answers. |
| Editorial exceptions | Source ambiguities and retained partition exceptions with their reasons. |

Use existing stable book and chapter identities. Do not invent a new identity each time the material is rebuilt. Approval and release records should reference the package revision externally; do not require a package to contain the hash of the commit that contains itself.

### Glossary requirements

Use the same tokenization and normalization rules as the reader. Reused tokens with different contextual meanings must be represented explicitly rather than resolved by accidental last-write-wins merging. Any generated chapter-wide glossary must detect conflicts and preserve correct hints for previously published parts.

### Exam requirements

Keep the display translation separate from the expected reverse answer. A human-readable explanation may be a phrase, while the current reverse-exam contract requires one French word in its source form, without an article.

Every expected answer must be supported by the corresponding part's source text. Preserve accents and grammatical forms. Accepted alternatives, if needed, must be explicit and supported by the exam engine; do not invent them during import.

The forward exam must have enough distinct, unambiguous translations to generate valid answer choices. A normal content addition must not alter grading rules, review colors, or attempt storage.

## 6. Review format

The editorial Markdown is itself the readable review document: for each fragment it shows the original, pronunciation, translation, and explanation together, plus connection notes, glossary hints, exam vocabulary and expected answers, and exceptions. `tools/content_packages.py --review-dir` can also generate a review from a package.

Do not maintain a separately edited review copy as another source of truth. If feedback is written on a review document, apply it to the editorial Markdown and regenerate the package. All representations must identify the same revision.

## 7. Approval and handoff

The handoff must identify:

- The repository commit containing the approved Markdown.
- The exact paths and book, chapter, and part scope.
- The authoritative source revision and validation report.
- The user's editorial approval of that revision.
- Whether the next requested operation is validation, preview, or production publication.

Preparing content, accepting its language quality, writing repository files, and authorizing production publication are distinct operations. On `main`, the push of new editorial Markdown starts validation and package pinning automatically; production deployment is a separate step. A technical failure does not justify silently modifying approved content.

## 8. Editorial acceptance checklist

- [ ] The source and covered range are identified.
- [ ] The partition follows the existing 22-fragment specification.
- [ ] Original text is complete, consecutive, and unchanged.
- [ ] Pronunciation uses the project's documented notation consistently.
- [ ] Translations and explanations have been reviewed in context.
- [ ] Connection notes accurately describe transitions.
- [ ] Glossary hints cover all clickable words and resolve contextual conflicts.
- [ ] Each part has ten valid exam entries and explicit reverse answers.
- [ ] The part length is comparable to other parts of the chapter.
- [ ] The review document matches the revision pushed to the repository.
- [ ] Exceptions and unperformed checks are disclosed.
- [ ] The user has approved the exact revision handed to publication.

## 9. Boundary with implementation

The schema, import tools, validators, and the `main` publication workflow are implemented; see [Current content publication process](current-publication-process.md). Changes to them, to grading, or to runtime behavior are separate development tasks. See the [publication specification](content-publication-workflow.md) for the broader target process and its remaining gaps.
