# Automatic editorial Preview

Scope: `feature/content-publication-pipeline` only. No production publication or merge into `main` is authorized by this workflow.

Note (2026-11-30): the pipeline described here belongs to the earlier feature-branch workflow (`prepare-editorial-packages.yml`). Content added on `main` is published by a different workflow, `publish-main-editorial.yml`, which has no Preview-deployment job; see [Current content publication process](current-publication-process.md). Check the workflow files before relying on the details below.

A content-authoring push runs the existing Markdown conversion and package checks. After all generated-state tests pass, `commit-packages` saves canonical JSON in its own commit and exposes its immutable SHA.

The dependent `select-preview-release` job selects only packages newly added by that commit whose corresponding Markdown changed in the triggering editorial commit. It preserves existing pins, validates canonical package hashes and source continuity, and runs Python, lint and browser checks against the selected release. Only after these checks pass does it commit `content/release.json` separately. The generated SQLite database is not committed.

`editorial-vercel-preview` explicitly depends on that release job; it does not rely on a bot push starting another workflow. It checks out the release SHA, verifies the configured Vercel project and current branch head, builds and deploys Preview without `--prod`, and reports the deployment URL. The existing manual release verification path remains available.

Safety: wrong branch, stale checkout, advanced remote branch, modified pins, unrelated package paths, unexpected working-tree changes, or failed tests stop the chain. Pushes are never forced. A workflow/configuration-only push with no newly generated package does not update the release or deploy. `workflow_dispatch` retains package preparation behavior; automatic release selection requires a push.

Failure recovery: inspect the failed job and rerun failed jobs only if the pinned branch head is unchanged. If the branch has advanced, review the new state instead of rebasing or force-pushing automatically. A deployment failure can leave a verified release commit without a deployed Preview; the summary must not call that a successful deployment.

Acceptance: the first full new-content run was planned for Chapter 17 Part 10. Local unit tests do not establish that GitHub Actions or Vercel deployment has succeeded.
