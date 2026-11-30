# Local reading statistics

No account, analytics service or server-side storage is used. A separate SQLite database is persisted as statistics.sqlite inside IndexedDB (fantomas-reader-statistics / files). The shipped library.sqlite is unchanged.

## Tables and semantics
- reading_sessions: book, start, last activity, end, accumulated reading milliseconds.
- reading_frame_views: session, sequence, show timestamp, accumulated milliseconds and JSON position (chapter, part, fragment, fr/pron/ru, excerpt).
- A session starts with the first visible frame. Leaving the reader or reloading ends it. Parts of the same book continue the session. Opening only the table of contents is not a reading session.
- Frames are visible presentations, including repeats, not proof of comprehension. Pronunciation is separate from French and Russian translation.
- Visible frame time includes manual pause, excludes loading, hidden tabs and dictionary dialogs. Leaving a visible page unattended still counts.
- Frames and checkpoints are saved asynchronously; checkpoint interval is 5 seconds. Closure/crash can lose data since the last successful save. An end timestamp may be missing.
- UUID upserts avoid duplicate retries; Web Locks serialize read/modify/write across tabs. Unsupported browsers display an error without preventing reading.
- SQLite export/import merges by IDs. Import validates version, integrity and record structure, max 20 MiB. Only import trusted backups.
- History belongs to this origin/browser profile. Preview domains have separate storage. Clearing site data deletes history. Persistence permission is optional and does not replace backups.
- The whole database is exported for checkpoints. Measure performance for large histories; a Worker or incremental storage may be needed later.

## Verification status
Historical note from the original patch: SQL schema, idempotent test inserts and integrity were checked with SQLite while preparing it, and the TypeScript build, Vite, lint, Playwright and production had not been run in that environment. The `main` publication workflow now runs `npm run lint`, `npm run test:e2e`, and `npm run build` when new content is published, but this page has not been re-audited against the current tests, and the manual acceptance steps below are not recorded as completed.

## Build and test
From app/: npm ci; npm run build; npm run lint.
Install Playwright browsers required by playwright.config.ts, then npm run test:e2e.
No external database, secrets, environment variables or new packages are required.

## Manual acceptance
1. Open chapter 15, pause, show original/pronunciation/translation: three frames.
2. Change part: same session. Open statistics and re-enter: new session.
3. Verify time, first/last position, repeats and each display mode.
4. Hide tab and open dictionary: time should not accumulate there; manual pause should count.
5. Reload and deploy again on the same origin: previous history remains.
6. Read in two tabs: both sessions survive without overwriting one another.
7. Export and import into a different browser profile; repeat import without duplicates. Reject corrupt backups without deleting current history.
8. Block IndexedDB or Web Locks: an explicit statistics error, reader still usable.
9. Check storage denial, quota failures, abrupt closure and return through browser back/forward cache.
