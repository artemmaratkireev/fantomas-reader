# Current content publication process

Status: describes what the repository automation does as of 2026-11-30, based on `.github/workflows/publish-main-editorial.yml`, `tools/publish_main_editorial.py`, and `content/release.json`. Where the older target documents ([authoring](content-authoring.md), [publication workflow](content-publication-workflow.md)) describe a broader plan, this page describes the implemented path. Production deployment is not covered: the workflow summary itself says deployment readiness must be verified separately in Vercel.

## Flow

1. Author a part as `content/editorial/<book-id>/<chapter-id>/part-NN.md` (two or more digits) following the [authoring instructions](guidelines/language-content-authoring-v1.md).
2. Push a commit to `main` that touches `content/editorial/**`. The workflow `Publish main editorial Markdown` starts. Runs are serialized by the `main-editorial-publication` concurrency group.
3. **Stage.** `tools/publish_main_editorial.py stage` checks that the checkout equals the pushed SHA and that `origin/main` still points to it, then reads the changes of that single commit (`SHA^..SHA`). Publication proceeds only if every changed path is an added or modified `content/editorial/<book>/<chapter>/part-NN.md`. Each file is converted with `tools/import_editorial_markdown.py` into `content/packages/<bookId>/<chapterId>/part-NN.json`, and its canonical SHA-256 is appended to `content/release.json`.
4. **Verify** (only when something was staged): `validate_library.py`; `build_library_sqlite.py` followed by `git diff --exit-code -- app/public/library.sqlite`; `content_selection.py`; `compile_content.py` into a temporary directory; all Python unit tests; then `npm ci`, lint, Playwright end-to-end tests, and the application build.
5. **Commit.** `publish_main_editorial.py commit` re-checks that `main` has not moved, verifies file hashes against the plan, and pushes one bot commit titled `Publish validated editorial content` whose body reads `Editorial source commit: <SHA>`. It contains the new package files and the updated `content/release.json`.

If the commit contains no eligible editorial change, the workflow reports that nothing was published.

## Rules that follow from the implementation

- A commit that mixes editorial parts with any other path (documentation, tools, tests) is not published at all. Keep content commits content-only.
- One commit may contain several new parts. They are published together.
- Do not push anything to `main` while a run is in progress. If `main` advances before the bot commit, the run fails with `main advanced; refusing stale publication`, and the part must be pushed again in a new commit.
- Correcting a part before the bot has published it is possible: push the fixed Markdown as a new commit, and the next run publishes that version. The earlier run for the superseded commit is refused as stale.
- Correcting a part after publication is rejected: the importer refuses to replace an existing canonical package or an existing pin in `content/release.json`. Such a correction needs a separate, reviewed migration task.
- The bot commit's presence on `main` (message plus the source SHA) is the confirmation that a part was published. Check it before pushing the next part.
- Packages are derived files. Do not edit `content/packages/**` or `content/release.json` by hand for normal content additions.

## What the pipeline does not prove

- It does not prove that Vercel built or promoted a deployment.
- It does not check linguistic quality beyond the structural rules (source continuity, glossary coverage, exam consistency, fragment limits).
- It does not enforce the part-length balance described in the [partition specification](chapter-partition-22-fragments.md): a part with shorter fragments passes validation if it respects the structural limits. Review part and fragment lengths editorially before pushing.

## Related documents

- [Editorial Markdown processing](guidelines/editorial-markdown-processing-v1.md)
- [Content package format](content-package-format.md)
- [Explicit content selection](content-release-selection.md)
