# Repository-Side Editorial Package Generation

Scope note (2026-11-30): this page describes the `Prepare editorial packages` workflow (`prepare-editorial-packages.yml`) as it runs on `feature/content-publication-pipeline`. Content added on `main` is published by `publish-main-editorial.yml`, which generates the package and its `content/release.json` pin in a single bot commit; see [Current content publication process](../current-publication-process.md). Statements below that the workflow does not run on `main` or that `release.json` is a separate approved commit apply only to this feature-branch workflow.

The `Prepare editorial packages` workflow generates JSON from committed editorial Markdown and, on `feature/content-publication-pipeline`, saves new packages in a separate bot commit. No user download or upload of JSON is needed.

## Sequence

1. The read-only preparation job runs editorial tests, converts Markdown, and uploads validated packages and provenance reports.
2. The commit job checks out the exact triggering SHA and downloads that run's artifact internally.
3. `tools/save_editorial_packages.py stage` regenerates data, checks all report and artifact contents, and writes only missing package files. Existing differing packages are rejected, never overwritten.
4. Python validation, database synchronization checks, the Python test suite, npm lint, and Playwright run against the generated repository state.
5. Only after success does the helper create and push a separate content-only commit. Its message records the source SHA, and the job summary includes the direct commit link.

The write job is restricted to the content pipeline branch. It does not run on main or on pull_request events. It checks that the remote branch still points to the triggering commit, refuses unrelated worktree changes, and pushes without force. If the branch advances or any validation fails, it stops instead of rebasing or guessing.

## Approval and Publication

Committing an approved editorial Markdown to this branch authorizes deterministic package generation and the subsequent content-only bot commit. This authorization does not permit changing language fields or selecting content for publication.

On this branch, `content/release.json` remains a separate, explicitly approved commit. This workflow never merges into main or publishes a new selection. Artifacts remain available for audit, but are not a required user handoff.

A push made with GITHUB_TOKEN does not launch a second push-triggered verification run. Therefore this workflow performs full generated-state checks before the bot commit; its successful run belongs to the source SHA, not a separately verified bot SHA. Do not claim a second CI run occurred. The later release-selection commit goes through normal CI and Preview acceptance.

## Local Tests

`python3 -m unittest discover -s tests -p 'test_editorial_save.py' -v`

Tests use temporary local Git repositories and a local bare remote. They cover content-only commits, provenance and data mismatches, unexpected changes, unsafe paths, branch restrictions, stale branches, no-op generation, and refusing to overwrite existing packages. The converter is mocked in these isolated save tests; repository integration remains covered by editorial conversion tests and the real workflow.
