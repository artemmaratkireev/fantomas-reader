# Content Authoring and Editorial Approval

Status: Target process specification. The unified package format and automation described here are not a statement of implemented functionality.

Companion document: [Content Publication Workflow](content-publication-workflow.md).

## 1. Purpose and scope

Separate the creation and approval of educational content from application development and publication. Adding a normal study part should be a data operation, not a feature-development task.

Content work includes chapter partitioning, French source fragments, approximate pronunciation, Russian translation, contextual explanations, connection notes, glossary hints, and exam vocabulary.

Content work excludes React changes, UI design, grading-engine changes, database migrations, CI configuration, and Vercel configuration. Those belong to separately approved technical tasks.

## 2. Responsibilities

- The user chooses the source and requested scope, reviews the educational material, requests corrections, and approves a specific revision.
- The content author prepares the package and readable review document, follows the editorial rules, and reports unresolved issues.
- Validators check objective constraints and report errors. They do not silently rewrite translations or decide literary meaning.
- The publication pipeline consumes the approved revision without creating or changing its educational content.

## 3. Editorial sequence

1. Receive the authoritative source and a task such as: prepare chapter 17, parts 5 and 6, without publication.
2. Confirm the source revision and the previously approved boundaries.
3. For a new chapter, prepare and review a whole-chapter partition plan before authoring individual parts.
4. Prepare the requested parts, including pronunciation, translation, explanations, hints, and exam words.
5. Run available content validation and generate a readable review document from the structured package.
6. Deliver the package, review document, validation results, and any exceptions to the user. Clearly distinguish checks that ran from checks merely proposed.
7. Apply editorial corrections until the user approves a specific revision. Content changes after approval require renewed editorial approval.
8. Store the approved package in the repository and hand its exact commit and scope to the publication workflow. Storing the package must not itself authorize production publication.

## 4. Partitioning and source integrity

The [chapter partition specification](chapter-partition-22-fragments.md) remains authoritative for editorial partitioning. This document does not replace its rules or automatically repartition existing material.

- Determine the number of parts separately for each chapter. Do not reuse another chapter's total.
- Every part, including the final part, contains exactly 22 nonempty study fragments.
- Aim for approximately ten French words per fragment and prefer natural semantic and grammatical boundaries. Apply the existing review and justification rules for length exceptions.
- Preserve source order, wording, punctuation, capitalization, and scene separators. Joining the fragments must reproduce the source; only permitted spacing differences may be normalized for comparison.
- Scene separators are structural markers, not extra study fragments.
- Preserve approved published boundaries and stable identifiers unless the user separately approves a revision.
- Distinguish the planned chapter total from the set of approved or published parts. A chapter plan is not a declaration that every planned part is available.

## 5. One canonical package per part

The target storage format is a versioned JSON package. A possible future location is `content/packages/<bookId>/<chapterId>/part-XX.json`. This path is a proposal, not an existing loader contract. The exact schema and migration must be implemented in a separate technical task.

The package must carry the following information:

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

Generate a readable Markdown document or equivalent preview from the canonical package. For each fragment, show the original, pronunciation, translation, and explanation together. Include connection notes, glossary hints, exam vocabulary and expected answers, and a summary of validation results and exceptions.

Do not maintain a separately edited review copy as another source of truth. If feedback is written on the review document, apply it to the canonical package and regenerate the review document. Both representations must identify the same revision.

## 7. Approval and handoff

The handoff must identify:

- The repository commit containing the approved packages.
- The exact package paths and book, chapter, and part scope.
- The authoritative source revision and validation report.
- The user's editorial approval of that package revision.
- Whether the next requested operation is validation, preview, or production publication.

Preparing content, accepting its language quality, writing repository files, and authorizing production publication are distinct operations. Each must have an explicit status. A technical failure does not justify silently modifying approved content.

## 8. Editorial acceptance checklist

- [ ] The source and covered range are identified.
- [ ] The partition follows the existing 22-fragment specification.
- [ ] Original text is complete, consecutive, and unchanged.
- [ ] Pronunciation uses the project's documented notation consistently.
- [ ] Translations and explanations have been reviewed in context.
- [ ] Connection notes accurately describe transitions.
- [ ] Glossary hints cover all clickable words and resolve contextual conflicts.
- [ ] Each part has ten valid exam entries and explicit reverse answers.
- [ ] The review document matches the canonical package revision.
- [ ] Exceptions and unperformed checks are disclosed.
- [ ] The user has approved the exact revision handed to publication.

## 9. Boundary with implementation

Implementing the schema, import tools, automatic discovery, validators, and publication workflow is a separate development project. This document alone does not migrate existing content or change runtime behavior. See the [publication specification](content-publication-workflow.md) for that target process.
