# Fantomas Reader architecture

This document records the initial architecture and distinguishes design goals from the current web implementation. See the [root README](../README.md) for current status and commands.

## System boundaries

`content/` holds source materials, `schemas/` describes source metadata, and `tools/` contains validation and build tools. The application consumes prepared materials. The design goal is to read without AI or a required network connection once a complete package is installed, including on first launch.

## Data

The conceptual hierarchy is book → chapter → paragraph → study fragment. A study part groups consecutive fragments within a chapter. The [chapter partition specification](chapter-partition-22-fragments.md) defines the editorial rules for new chapters.

Keep stable identifiers and align language variants by meaning. The ordinary reader and Navigator should share a content source. Glossary hints should be tied to a particular word or expression in context. Pronunciation has its own language and notation; the interface language does not automatically determine the translation or pronunciation. Do not generate unavailable combinations at runtime.

## Local storage

Keep the shipped library separate from user data. The web app uses SQLite for the library; see [local statistics](local-statistics.md) for reading history and the root README for IndexedDB exam history. Do not commit user data to Git. The initial proposal called for a separate `user.sqlite` for progress and settings; it was a design proposal, not a description of all current storage.

## Technology and extension goals

The web app uses React, TypeScript, and Vite. The initial proposal also included Capacitor for Android and a platform-specific SQLite integration. Keep media local and link it by identifier. Future illustrations and animations should use typed attachments; unknown optional attachments should not block reading. Local content-package import is a future capability.

## Verification goals

The original prototype criteria called for one book and one chapter in three languages, ordinary reading and a Navigator, a local illustration, position restoration, and testing offline on a phone. These are design goals rather than a report of completed acceptance tests.
