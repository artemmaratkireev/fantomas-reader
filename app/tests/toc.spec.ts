import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'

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

test('catalog to table of contents, exact headings, mobile layout and back', async ({ page }) => {
  await page.goto('/#welcome')
  await page.getByRole('link', { name: 'Фантомас', exact: true }).click()
  await page.getByRole('link', { name: book.title, exact: true }).click()
  const heading = page.getByRole('heading', { name: book.title, exact: true })
  await expect(heading).toBeFocused()
  const chapters = page.getByRole('list', { name: 'Главы' })
  await expect(chapters.getByRole('listitem')).toHaveCount(30)
  await expect(chapters.getByRole('listitem')).toHaveText(expectedTitles)
  await expect(chapters.getByRole('link')).toHaveCount(1)
  await expect(chapters.getByRole('link', { name: expectedTitles[14], exact: true })).toHaveAttribute(
    'href',
    `#books/${book.id}/chapters/${book.id}-ch015/parts/1`,
  )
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
