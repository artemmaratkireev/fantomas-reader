# Prepared Editorial Package Artifacts

`Prepare editorial packages` validates committed editorial Markdown and prepares downloadable JSON packages without modifying the repository.

## Triggers

The workflow runs on pushes affecting editorial Markdown, canonical source Markdown, content packages, editorial processing tools or tests, or the workflow itself. It can also be dispatched manually once GitHub exposes the workflow for manual dispatch. The first push adding this workflow triggers it in the current branch; no merge into main is required for that automatic run.
Changes only to guidelines do not trigger this preparation workflow.

## What the Workflow Does

1. Checks out the triggering commit with persisted Git credentials disabled.
2. Runs the editorial importer and preparation tests with Python 3.12.
3. Calls the existing Markdown converter for every committed `content/editorial/*/*/part-*.md` file.
4. Writes packages and validation reports to a temporary directory outside the checkout.
5. Publishes the complete bundle only if all inputs succeed, then uploads an artifact named `editorial-packages-<commit SHA>` with a 14-day retention period.

The bundle contains:

- `content/packages/<book>/<chapter>/part-NN.json`: generated package.
- The adjacent `part-NN.validation.json`: validation result, warnings, exact editorial/source hashes, canonical package hash, and intended repository destination.
- `manifest.json`: triggering commit SHA and all package reports.

An existing committed package must match the regenerated data. A mismatch fails preparation instead of overwriting or silently changing approved content. If an input fails, no partial bundle is published.

## Review and Commit Separately

Open the successful run in GitHub Actions and retrieve its artifact. Before committing a package, verify the artifact's triggering commit and report hashes against the approved Markdown revision. A successful workflow run alone is not approval to publish.

Review the generated JSON and report, obtain approval for the exact content commit, and commit the package separately. Wait for its CI result before separately changing `content/release.json` for Preview.

This workflow has read-only repository permissions. It never pushes commits, modifies the release manifest, or deploys content. It does not change the importer, existing verification workflow, or language material.
