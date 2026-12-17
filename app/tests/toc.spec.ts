import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'
import { speedBookId, speedChapterIds } from '../src/lib/speedAssets'

const manifestPath = fileURLToPath(new URL('../../content/books/le-pendu-de-londres/book.json', import.meta.url))
const book = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
  id: string; title: string; originalLanguage: string
  chapters: { texts: Record<string, string> }[]
}
const route = `/#books/${book.id}`
const expectedTitles = book.chapters.map((chapter) => {
  const text = readFileSync(resolve(dirname(manifestPath), chapter.texts[book.originalLanguage]), 'utf8').replace(/^\uFEFF/, '')
  const heading = text.split(/\r?\n/).find((line) => /^ {0,3}#{1,6}[\t ]+/.test(line))
  if (!heading) throw new Error('Missing chapter heading')
  return heading.replace(/^ {0,3}#{1,6}[\t ]+/, '').replace(/[\t ]+#+[\t ]*$/, '').trim()
})

test('catalog to table of contents, exact headings, mobile layout and back', async ({ page, request }) => {
  const response = await request.get('/content-release.json')
  expect(response.ok()).toBe(true)
  const release = await response.json() as { chapters: { bookId: string; chapterId: string }[] }
  const linked = new Set(release.chapters.filter((chapter) => chapter.bookId === book.id).map((chapter) => chapter.chapterId))
  if (book.id === speedBookId) for (const id of speedChapterIds) linked.add(id)
  const linkedCount = linked.size
  await page.goto('/#welcome')
  await page.getByRole('link', { name: 'Фантомас', exact: true }).click()
  await page.getByRole('link', { name: book.title, exact: true }).click()
  const heading = page.getByRole('heading', { name: book.title, exact: true })
  await expect(heading).toBeFocused()
  const chapters = page.getByRole('list', { name: 'Главы' })
  await expect(chapters.getByRole('listitem')).toHaveCount(30)
  await expect(chapters.getByRole('listitem')).toHaveText(expectedTitles)
  await expect(chapters.getByRole('link')).toHaveCount(linkedCount)
  await expect(chapters.getByRole('link', { name: expectedTitles[14], exact: true })).toHaveAttribute('href', `#books/${book.id}/chapters/${book.id}-ch015/parts/1`)
  await expect(chapters.getByRole('button')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible()
  await page.goForward()
  await expect(heading).toBeVisible()
  await page.getByRole('link', { name: 'К списку книг' }).click()
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeFocused()
})

test('direct link and reload preserve table of contents', async ({ page }) => {
  await page.goto(route)
  await page.reload()
  await expect(page.getByRole('heading', { name: book.title, exact: true })).toBeFocused()
  await expect(page).toHaveTitle(`${book.title} — Фантомас`)
  await expect(page.getByRole('list', { name: 'Главы' }).getByRole('listitem')).toHaveText(expectedTitles)
})

test('unknown book has an explicit recovery route', async ({ page }) => {
  await page.goto('/#books/unknown-book')
  await expect(page.getByRole('heading', { name: 'Книга не найдена' })).toBeFocused()
  await page.getByRole('link', { name: 'К списку книг' }).click()
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible()
})

test('chapter mode choice stays inline and opens the selected navigator', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(route)
  const first = page.getByRole('link', { name: expectedTitles[14], exact: true })
  const second = page.getByRole('link', { name: expectedTitles[15], exact: true })
  await first.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`#books/${book.id}$`))
  await expect(first).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(first).toHaveAttribute('aria-expanded', 'false')
  await first.click()
  await second.click()
  await expect(first).toHaveAttribute('aria-expanded', 'false')
  await expect(second).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('group', { name: /^Режим чтения/ })).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Навигатор', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${book.id}-ch016/parts/1$`))
  await expect(page.getByRole('heading', { name: 'Часть 1 из 18', exact: true })).toBeVisible()
})

test('speed reading is an empty white frame on a dark background and supports reload and back', async ({ page }) => {
  await page.goto(route)
  const chapter = page.getByRole('link', { name: expectedTitles[14], exact: true })
  await chapter.click()
  await chapter.click()
  await expect(page.getByRole('link', { name: 'Скорочтение', exact: true })).toHaveCount(0)
  await chapter.click()
  await page.getByRole('link', { name: 'Скорочтение', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${book.id}-ch015/speed$`))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Скорочтение', exact: true })).toBeFocused()
  const frame = page.getByTestId('speed-reading-frame')
  await expect(frame).toBeEmpty()
  await expect(frame).toHaveCSS('border-top-color', 'rgb(255, 255, 255)')
  await expect(frame).toHaveCSS('background-color', 'rgb(17, 17, 17)')
  await page.goBack()
  await expect(page.getByRole('heading', { name: book.title, exact: true })).toBeVisible()
  await page.goForward()
  await page.getByRole('link', { name: 'К оглавлению' }).click()
  await expect(page.getByRole('heading', { name: book.title, exact: true })).toBeFocused()
  await expect(page.getByRole('link', { name: expectedTitles[0], exact: true })).toHaveCount(0)
  await page.goto(`/#books/${book.id}/chapters/unknown/speed`)
  await expect(page.getByRole('heading', { name: 'Глава не найдена' })).toBeVisible()
  await expect(frame).toHaveCount(0)
})

test('speed reading does not depend on Navigator publication', async ({ page, request }) => {
  test.skip(book.id !== speedBookId, 'speed reading is configured for one book')
  const response = await request.get('/content-release.json')
  expect(response.ok()).toBe(true)
  const release = await response.json() as { chapters: { bookId: string; chapterId: string }[] }
  const published = new Set(release.chapters.filter((chapter) => chapter.bookId === book.id).map((chapter) => chapter.chapterId))
  const speedOnly = speedChapterIds.filter((id) => !published.has(id))
  test.skip(speedOnly.length === 0, 'every speed-reading chapter is also published in Navigator')
  for (const id of speedOnly) {
    const index = Number(id.slice(-3)) - 1
    await page.goto(`${route}/chapters/${id}/speed`)
    await expect(page.getByRole('heading', { name: 'Скорочтение', exact: true })).toBeVisible()
    await expect(page.getByTestId('speed-page')).toBeVisible()
    await page.goto(route)
    const link = page.getByRole('link', { name: expectedTitles[index], exact: true })
    await link.click()
    await expect(page.getByRole('link', { name: 'Скорочтение', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Навигатор', exact: true })).toHaveCount(0)
  }
})
