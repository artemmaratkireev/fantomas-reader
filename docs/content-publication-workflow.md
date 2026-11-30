# Content Publication Workflow

Status: Target architecture with a partial implementation. The `main` workflow `publish-main-editorial.yml` already validates new editorial Markdown, generates packages, pins them in `content/release.json`, runs the Python, lint, browser, and build checks, and commits the result; see [Current content publication process](current-publication-process.md). Items in this document that go beyond that (an operation parameter such as `validate`/`preview`/`publish`, production authorization gates, a single deployment owner, reproducible generated databases, release provenance reports) are not claimed to be implemented. As of this writing the workflow still verifies that the committed `app/public/library.sqlite` is in sync, so the legacy committed database policy remains in effect.

Companion document: [Content Authoring and Editorial Approval](content-authoring.md).

## 1. Objective

Publish approved study content through one permanent, parameterized technical workflow. Normal part publication must not require editing application components, adding per-part TypeScript imports, changing test expectations solely because a part count increased, or creating a chapter-specific workflow.

Keep three responsibilities separate:

1. Content authoring and editorial approval.
2. Application engineering: design, features, grading logic, storage migrations, and pipeline maintenance.
3. Content publication: validation, import, library generation, testing, and deployment.

A content-only release must use the existing approved application behavior. Any required engineering change is a separate reviewed task, not an unannounced part of publication.

## 2. Release inputs and authorization

The workflow should accept an operation such as `validate`, `preview`, or `publish`, an immutable source commit, and an explicit set of package paths or publication scope. Resolve branch names to a commit before processing; never keep following a moving branch throughout a run.

Production publication requires the user's approval of the exact content revision and authorization to publish it. Uploading packages to a content branch is not that authorization. Workflow permissions and deployment settings must enforce this distinction.

The same source revision and generated release inputs must be used for validation, tests, and deployment. If the source, application code, or selected content changes, invalidate the earlier results and rerun the relevant checks.

## 3. Permanent pipeline stages

### Stage A: Validate packages

- Validate the schema version, identifiers, required fields, allowed paths, and package uniqueness.
- Check fragment indexes, the 22-fragment rule, source coverage, punctuation and scene markers, and editorial exception records.
- Check glossary coverage using reader-compatible tokenization and reject unresolved contextual conflicts.
- Check ten exam entries per part, source-supported expected answers, and sufficient unambiguous forward-exam alternatives.
- Reject missing dependencies and unsupported formats with actionable errors identifying the package, field, or fragment.

Validators must not rewrite approved translations, invent missing hints, adjust source text, or change grading behavior to make a package pass. Editorial corrections return to the authoring process for approval.

### Stage B: Import and discover content

Read the approved packages through a generic importer. Derive navigation, word lists, exam availability, and publication metadata from validated data rather than manually maintained arrays of part numbers.

Maintain a clear distinction between planned parts, stored packages, and published parts. Do not expose unapproved material or advertise a complete-chapter exam while the chapter is still incomplete. Preserve stable identities so content releases do not detach existing reading history or exam attempts.

Where compatibility requires the current directory layout, generate it through an adapter. Generated intermediate files are not a second editorial source.

### Stage C: Generate the library database

Build the shipped SQLite library from the validated source packages. Treat it as a generated release artifact, not an independently edited content source. A release must not depend on a manual binary-database commit or a bot-commit loop.

Prefer reproducible generation with deterministic ordering and recorded build provenance. Package the resulting database with the application build. Never include personal reading statistics or exam history in the shipped library or commit user data to Git.

This policy is a target change: existing CI rules that require a committed SQLite file must be migrated explicitly, together with their replacement integrity checks. Do not simply remove a failing check without preserving its purpose.

### Stage D: Verify the application and content

Run content validation, library and importer tests, linting, TypeScript compilation, and the browser regression suite. Verify that the generated database actually contains the selected parts and their reading layers, hints, and exam words.

Use generic data-driven checks for part counts, source coverage, navigation boundaries, glossary coverage, and exam readiness. Keep focused regression tests for known defects and stable reference examples; generic checks do not replace them.

Exercise both exam directions, scoring and review behavior, mobile layout, saved attempts, and isolation of history between parts. Keep user-data compatibility checks when importer or application changes could affect it.

### Stage E: Build and preview

Build a deployable application from the verified inputs and generated database. A preview operation produces a preview deployment and report without updating production. If a preview is used as a release checkpoint, record its relationship to the exact source revision and build.

If deployment-specific configuration requires separate preview and production builds, make the distinction explicit. Revalidate the production build as needed rather than claiming that different outputs are the same artifact.

### Stage F: Publish

Publish only after all required checks pass and production authorization is present. Choose one deployment owner: either a gated Vercel Git-integration flow or an Actions-controlled flow using an appropriately configured prebuilt deployment. Do not leave a second independent production-deployment path able to bypass the checks or approval.

The workflow must not modify approved content as a side effect of deployment. A failed run must not publish a partial release.

### Stage G: Report and retain release provenance

Report the package scope, source commit, validation and test results, database and build identity, deployment URL and status, and any unresolved limitations. Clearly distinguish repository upload, successful build, preview deployment, and production publication.

Retain enough provenance to identify which content and application revision is deployed and to restore a previous known-good release without reconstructing it from chat history. Do not report a successful deployment merely because a job was queued or a deployment request was accepted.

## 4. Failure handling and safety

- Stop at the first failed required stage and report a useful diagnostic.
- Return linguistic or source-integrity problems to editorial review; handle code defects as engineering work.
- Do not expose drafts when only a subset of packages is selected for publication.
- Serialize or otherwise protect production releases against concurrent conflicting publications.
- Keep secrets in the CI/deployment secret store and grant jobs only the permissions they need.
- Keep the shipped content database separate from user data.
- Define rollback for the application and shipped library together; do not casually erase or roll back users' local histories.

## 5. One-time implementation work

1. Inventory the current content, loaders, vocabulary registration, database builder, tests, and deployment triggers.
2. Formalize the versioned package schema and provide a template and generated editorial review format.
3. Implement validators and a generic importer or compatibility adapter.
4. Migrate automatic navigation and exam discovery while preserving existing content identities and approved boundaries.
5. Replace manual database synchronization with generated release artifacts and equivalent integrity checks.
6. Add data-driven content tests while retaining behavioral and defect regression tests.
7. Implement the permanent publication workflow and select a single gated production-deployment path.
8. Pilot it with a new part, verify existing chapters and stored user histories, and document the operator interface.
9. Retire superseded chapter-specific automation only after the replacement is verified. Do not delete existing workflows or data merely by adopting this document.

Keep this migration separate from ordinary content authoring. Do not introduce a CMS, a second repository, or a new server unless a concrete requirement justifies it; begin with separation inside the existing repository.

Progress as of 2026-11-30: steps 2, 3, and a main-branch form of step 7 exist (schema, template, validators, importer, `publish-main-editorial.yml`), and several parts of Chapters 17–19 have been published through them. Steps 5 and 9 are not done: the committed SQLite synchronization check still runs, and older workflows (for example the feature-branch preview and one-off chapter workflows) remain in `.github/workflows/`.

## 6. Definition of done

The target process is ready when the user can request content, review and approve its generated editorial document, upload the approved package, and start the permanent publication workflow without application-code edits or a new workflow for each part.

A successful publication validates the approved revision, generates and verifies its library, passes the required application checks, and publishes through the authorized deployment path with an auditable result. A failed publication leaves production on the previous known-good release.

## 7. Relationship to existing documentation

Use [Content Authoring and Editorial Approval](content-authoring.md) for editorial ownership and handoff, the [partition specification](chapter-partition-22-fragments.md) for fragment boundaries, and [architecture](architecture.md) for the application's broader boundaries. Existing formats and automation remain in effect until an explicit implementation task migrates them.
