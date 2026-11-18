# 001. Separate application code from library materials

Status: Accepted for the initial project structure.

## Context

Book content is prepared and edited independently of the interface. The app should read prepared content offline and support new attachment types.

## Decision

Keep a single repository with `app/`, `content/`, `schemas/`, `tools/`, `tests/`, and `docs/`. Do not create a separate HTML Navigator with duplicated application logic for each passage.

## Consequences

Interface changes do not require editing the books. Book changes are validated separately. Building the local library is a separate step.

Create future directories when they have real files rather than adding empty directories with `.gitkeep` placeholders. Add automation, dependencies, and platform projects only when a working implementation needs them.
