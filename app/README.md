# Fantomas Reader web app

The app uses React, TypeScript, and Vite. The catalog and book metadata are loaded from `../content/` at build time rather than maintained separately in the UI. The current interface is in Russian; book titles appear in their original language.

Chapters 15 and 16 of Le Pendu de Londres are available in the Navigator with French text, pronunciation, Russian translation, and glossary hints. The Words page offers part and chapter exams, answer reviews, and local attempt history. See the [root README](../README.md) for current features and instructions for preparing a new chapter.

## Local development

Run from `app/` with Node.js 24 and npm:

```sh
npm ci
npm run dev
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

npm generates `package-lock.json`; do not edit it by hand. The build output is in `dist/`. `npm run preview` serves that output locally; it does not deploy it. See [the architecture notes](../docs/architecture.md) for longer-term goals. Guaranteed first launch without a network connection is not a claim about the current web build.
