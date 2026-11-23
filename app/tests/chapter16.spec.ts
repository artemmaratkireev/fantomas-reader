import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { chapter16Words } from '../src/lib/chapter16Vocabulary'

const book = 'le-pendu-de-londres'
const chapter = `${book}-ch016`
const words = '/#words'
const toc = `/#books/${book}`
const examLink = (part: number) => `#words?book=${book}&chapter=${chapter}&part=${part}&exam=1`
const chapter16Exam = 'Экзамен по главе 16 — Le Pendu de Londres'

test('opens Chapter 16 from contents and traverses all parts', async ({ page }) => {
  await page.goto(toc)
  await page.getByRole('link', { name: /^16 – LA NUIT/ }).click()
  await page.getByRole('link', { name: 'Навигатор', exact: true }).click()
  const previous = page.getByRole('button', { name: 'Предыдущая часть' })
  const next = page.getByRole('button', { name: 'Следующая часть' })
  await expect(previous).toBeDisabled()
  await page.locator('#pause').click()
  await page.locator('.word').filter({ hasText: /^gerce$/ }).click()
  await expect(page.locator('#hm')).toContainText('девка')
  await page.locator('#close').click()
  await page.locator('#next').click()
  await expect(page.locator('#text')).toHaveAttribute('class', /pron/)
  await page.locator('#next').click()
  await expect(page.locator('#text')).toHaveAttribute('lang', 'ru')
  await expect(page.locator('#note')).not.toBeEmpty()
  for (let part = 2; part <= 18; part++) {
    await next.click()
    await expect(page.getByRole('heading', { name: `Часть ${part} из 18`, exact: true })).toBeVisible()
    await expect(page.locator('.word').first()).toBeVisible()
  }
  await expect(next).toBeDisabled()
  await previous.click()
  await expect(page.getByRole('heading', { name: 'Часть 17 из 18' })).toBeVisible()
  await page.getByLabel('Выбор части').selectOption('1')
  await expect(previous).toBeDisabled()
  await expect(page.locator('.word').first()).toHaveText('Avec')
})

async function completeAndReview(page: Page, pool: readonly { original: string; translation: string }[], size: number) {
  const translations = new Map(pool.map(word => [word.original, word.translation]))
  const presented = new Set<string>()
  for (let i = 1; i <= size; i++) {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Вопрос ${i} из ${size}`)
    const word = await page.locator('h2[lang=fr]').innerText()
    const correct = translations.get(word)
    expect(correct).toBeTruthy()
    presented.add(word)
    const options = page.getByRole('button')
    await expect(options).toHaveCount(3)
    if (i % 2) await page.getByRole('button', { name: correct!, exact: true }).click()
    else {
      const wrong = (await options.allTextContents()).find(option => option !== correct)!
      await page.getByRole('button', { name: wrong, exact: true }).click()
    }
  }
  expect(presented.size).toBe(size)
  await expect(page.getByRole('status')).toHaveText('Попытка сохранена в этом браузере.')
  await expect(page.getByText(`Правильных ответов: ${size / 2} из ${size}.`, { exact: false })).toContainText('Оценка: 5/10')
  const review = page.locator('main > ol > li')
  await expect(review).toHaveCount(size)
  const expected = await review.allTextContents()
  expect(expected.filter(row => row.includes('Неверно. Правильный ответ:'))).toHaveLength(size / 2)
  await page.reload()
  const saved = page.locator('details').first()
  await saved.locator('summary').click()
  await expect(saved.locator('li')).toHaveText(expected)
}

test('chapter exam is unlocked on a fresh profile; two reviews survive reloads', async ({ page }) => {
  await page.goto(words)
  await page.getByRole('link', { name: chapter16Exam, exact: true }).click()
  await expect(page.locator('details')).toHaveCount(0)
  for (let attempt = 1; attempt <= 2; attempt++) {
    await completeAndReview(page, chapter16Words.flat(), 20)
    await expect(page.locator('details')).toHaveCount(attempt)
  }
  await page.goto(words)
  await page.getByRole('link', { name: /Экзамен по главе 15/ }).click()
  await expect(page.getByText(/пока нет завершённых попыток/)).toBeVisible()
  await page.goto('/' + examLink(18))
  await expect(page.getByText(/пока нет завершённых попыток/)).toBeVisible()
})

for (const [index, pool] of chapter16Words.entries()) {
  test(`part ${index + 1} has ten source words and a persistent answer review`, async ({ page }) => {
    const part = index + 1
    const file = `../../content/books/${book}/navigator/ch016/parts/part-${String(part).padStart(2, '0')}.json`
    const source = JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as { fragments: { original: string }[] }
    const tokens = new Set(source.fragments.flatMap(f => f.original.match(/[\p{L}\p{M}\p{N}]+(?:[’'-][\p{L}\p{M}\p{N}]+)*/gu) ?? []))
    expect(new Set(pool.map(word => word.original)).size).toBe(10)
    for (const word of pool) expect(tokens.has(word.original)).toBe(true)
    await page.goto(`${toc}/chapters/${chapter}/parts/${part}?fragment=22&frame=ru`)
    await page.getByRole('link', { name: 'Слова этой части' }).click()
    await expect(page.getByRole('heading', { name: `Глава 16 · Часть ${part} · 10 слов` })).toBeFocused()
    await page.locator(`a[href="${examLink(part)}"]`).click()
    await completeAndReview(page, pool, 10)
    await page.goto(words)
    await page.getByRole('link', { name: chapter16Exam, exact: true }).click()
    await expect(page.getByText(/пока нет завершённых попыток/)).toBeVisible()
  })
}
