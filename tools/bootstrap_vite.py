"""Create the initial Vite app once; run only in a clean repository checkout."""
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"
if sorted(p.name for p in APP.iterdir()) != ["README.md"]:
    raise SystemExit("Refusing to overwrite a non-empty app (only README.md is allowed)")

FILES = {
    'index.html': '''<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#101827" />
    <title>Фантомас</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
''',
    'src/main.tsx': '''import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
''',
    'src/App.tsx': '''import { useEffect, useRef, useState } from 'react'
import catalog from '../../content/catalog.json'

type Book = { id: string; title: string; authors: string[] }
const manifests = import.meta.glob<Book>('../../content/books/*/book.json', {
  eager: true, import: 'default',
})
const books = catalog.books.map((entry) => {
  const book = manifests[`../../content/${entry.manifest}`]
  if (!book || book.id !== entry.id) throw new Error(`Invalid book: ${entry.id}`)
  return book
})

export default function App() {
  const [showBooks, setShowBooks] = useState(window.location.hash === '#books')
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const sync = () => setShowBooks(window.location.hash === '#books')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = showBooks ? 'Книги — Фантомас' : 'Фантомас'
    if (showBooks) heading.current?.focus()
  }, [showBooks])

  if (!showBooks) return (
    <main className="welcome">
      <a className="welcome-title" href="#books">Фантомас</a>
    </main>
  )

  return (
    <main className="catalog">
      <a className="back" href="#welcome">Назад</a>
      <h1 ref={heading} tabIndex={-1}>Книги</h1>
      {books.length === 0 ? <p>В библиотеке пока нет книг.</p> : (
        <ol className="book-list">
          {books.map((book) => (
            <li key={book.id}>
              <h2>{book.title}</h2>
              <p>{book.authors.join(', ')}</p>
            </li>
          ))}
        </ol>
      )}
    </main>
  )
}
''',
    'src/index.css': '''* { box-sizing: border-box; }
:root {
  font-family: system-ui, sans-serif;
  color: #fff;
  background: #101827;
  color-scheme: dark;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}
body { margin: 0; min-width: 280px; }
a { color: inherit; }
a:focus-visible { outline: 2px solid #8bd5ff; outline-offset: 8px; }
.welcome {
  min-height: 100vh;
  min-height: 100svh;
  display: grid;
  place-items: center;
  padding: 24px;
}
.welcome-title {
  font-size: clamp(2.5rem, 10vw, 5rem);
  font-weight: 400;
  text-decoration: none;
  line-height: 1.2;
}
.catalog { max-width: 800px; margin: 0 auto; padding: 32px 24px; }
.back { display: inline-block; padding: 12px 0; }
h1 { margin: 24px 0; font-size: 2rem; }
h1:focus { outline: none; }
.book-list { margin: 0; padding-left: 1.5rem; }
.book-list li { padding: 16px 0; border-bottom: 1px solid #344155; }
h2 { margin: 0 0 8px; font-size: 1.25rem; overflow-wrap: anywhere; }
.book-list p { margin: 0; color: #bdc7d6; }
''',
    'playwright.config.ts': '''import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: { browserName: 'chromium', baseURL: 'http://127.0.0.1:4173', viewport: { width: 390, height: 844 } },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
})
''',
    'tests/welcome.spec.ts': '''import { test, expect } from '@playwright/test'

test('welcome opens the actual catalog and returns', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Фантомас', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Фантомас', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Le Pendu de Londres' })).toBeVisible()
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 390)
  await page.getByRole('link', { name: 'Назад', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Фантомас', exact: true })).toBeVisible()
})

test('keyboard activation and browser back work', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Фантомас', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeFocused()
  await page.goBack()
  await expect(page.getByRole('link', { name: 'Фантомас', exact: true })).toBeVisible()
})
''',
    'README.md': '''# Fantomas Reader — приложение

React + TypeScript + Vite. Первый маршрут: «Фантомас» → «Книги» → «Назад».
Каталог и описания книг включаются в сборку из `../content/`; список в UI
не дублируется вручную. Названия книг пока показаны в оригинале.

Из папки `app/` (Node.js 24, npm):

```sh
npm ci
npm run dev
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Команды установки и сборки первоначально выполняет GitHub Actions.
`package-lock.json` создаётся npm, не вручную. Сборка находится в `dist/`.
`npm run preview` запускает её локальный просмотр, не публикует сайт.

Интерфейс пока русский; выбор языка отложен. Книги в каталоге ещё не открываются.
Android/Capacitor, SQLite, чтение, навигатор и гарантированный первый запуск
без сети не реализованы. Материалы книг не меняются. План дальнейших модулей
сохранён в `../docs/architecture.md` и документах проекта.
''',
}

with tempfile.TemporaryDirectory() as temporary:
    subprocess.run(["npm", "create", "vite@latest", "fantomas-vite", "--", "--template", "react-ts", "--no-interactive"], cwd=temporary, check=True)
    scaffold = Path(temporary) / "fantomas-vite"
    for relative in ("src/assets", "public"):
        shutil.rmtree(scaffold / relative, ignore_errors=True)
    (scaffold / "src/App.css").unlink(missing_ok=True)
    for relative, content in FILES.items():
        target = scaffold / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
    package_path = scaffold / "package.json"
    package = json.loads(package_path.read_text(encoding="utf-8"))
    package["name"] = "fantomas-reader"
    package["private"] = True
    package["scripts"]["test:e2e"] = "playwright test"
    package_path.write_text(json.dumps(package, indent=2) + "\n", encoding="utf-8")
    gitignore = scaffold / ".gitignore"
    with gitignore.open("a", encoding="utf-8") as handle:
        handle.write("\nplaywright-report/\ntest-results/\n")
    shutil.copytree(scaffold, APP, dirs_exist_ok=True)
