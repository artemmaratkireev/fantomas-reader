# Vercel Preview After Verification

Scope note (2026-11-30): this page describes the Preview job of the `Verify reader` workflow for `feature/content-publication-pipeline`. The `main` publication workflow `publish-main-editorial.yml` has no Vercel step, and the repository checks do not prove a production deployment; verify deployments in Vercel. The IDs, branch, and policy below were recorded for the feature branch and PR 4 and have not been re-checked against current Vercel settings.

The `Vercel Preview` job in `Verify reader` depends on successful verification and deploys the same branch-head SHA that the verification job checks. Pull request verification now explicitly checks the PR head, not GitHub's synthetic merge ref.

## Existing Target

- Team: dpm25 (`team_JErzOD6N8HvickbC9sA9ltCR`).
- Project: fantomas-reader (`prj_rXxcJJoUXmTP2MeIPcOjb2dwcbDE`).
- Vercel Root Directory: `app`.
- Branch: `feature/content-publication-pipeline`.

These nonsecret IDs were obtained from the existing Vercel bot comment on PR 4. The workflow does not create a different Vercel project or alter project settings.

## Deployment Policy

Only same-repository PRs from the content pipeline branch and manual runs on that branch can reach the deployment gate. Forks and main are excluded. Updates trigger deployment when `content/release.json`, the verification workflow, or the Preview helper/tests change. Guidelines, editorial drafts, and unselected packages do not independently trigger this explicit deployment job.

The initial workflow change qualifies, so it will attempt to deploy the current selection, including Part 7, after checks pass. An advanced branch causes preflight to fail rather than deploy a stale commit.

The pinned CLI runs `vercel pull --environment=preview`, `vercel build`, and `vercel deploy --prebuilt`. No command uses `--prod`. A successful CLI deployment is followed by URL validation and a direct link in the job summary. This does not replace manual acceptance of reading layers, hints, navigation, and exams.

## Authorization Diagnostics

The only required repository secret is `VERCEL_TOKEN`, with access to the existing team/project. Configure it in GitHub Settings → Secrets and variables → Actions. Never paste it into chat, source code, or logs. Organization and project IDs are already supplied by the job and are not requested from the user.

The preflight checks the secret's presence, queries the Vercel project API, and verifies the expected project ID and `app` root. Missing tokens, denied access, different project configuration, build errors, and deployment errors fail the job explicitly. It never prints token values or API response bodies.

The available GitHub connector cannot enumerate or create repository secrets or mint Vercel tokens. Until the real preflight runs, token availability and remote authorization are unverified. If the token is missing, the account owner must authorize Vercel and add it securely once, then rerun verification.

## Existing Git Integration

The Vercel Git integration already exists and is left unchanged. Its settings may independently create other deployments. The new explicit job provides a visible CI dependency and result for release selection; it does not claim to diagnose why a particular earlier Git integration deployment was omitted.

## Tests

`python3 -m unittest discover -s tests -p 'test_vercel_preview.py' -v`

Tests mock Git and HTTP operations; they do not call Vercel or use real credentials. They cover release/configuration gates, docs and unselected content, fork/main exclusion, manual runs, malformed SHAs, Git failures, missing tokens, wrong targets, authorization failures without token disclosure, and URL validation.
