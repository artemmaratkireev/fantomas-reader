import { expect, test } from '@playwright/test'
import { chapter19ReverseWords, chapterReverseVocabulary } from '../src/lib/chapterReverseVocabulary'

const book = 'le-pendu-de-londres'
const chapter = 'le-pendu-de-londres-ch019'
const lastPart = 20
const chapterKey = `fantomas-reverse-exam:${book}:${chapter}:chapter`
const partKey = `fantomas-reverse-exam:${book}:${chapter}:${lastPart}`

test('chapter 19 reverse vocabulary rejects missing part exams', () => {
  expect(chapter19ReverseWords).toHaveLength(20)
  expect(new Set(chapter19ReverseWords.map((word) => word.original)).size).toBe(20)
  expect(new Set(chapter19ReverseWords.map((word) => word.translation)).size).toBe(20)
  expect(new Set(chapter19ReverseWords.map((word) => word.partNumber)).size).toBe(20)
  for (const word of chapter19ReverseWords) expect(word.original).toMatch(/^\p{L}+$/u)
  type Part = Parameters<typeof chapterReverseVocabulary>[0]
  const target = { bookId: book, chapterId: chapter } as Part
  expect(chapterReverseVocabulary(target, [])).toEqual([])
  expect(chapterReverseVocabulary({ ...target, chapterId: 'le-pendu-de-londres-ch999' }, [])).toEqual([])
})

test('chapter 19 reverse exam has 20 part-exam words, adjacent links and separate persistent history', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999999 })
  await page.goto('/#words')
  await expect(page.getByRole('heading', { name: 'Слова', exact: true })).toBeVisible()
  for (const word of chapter19ReverseWords) {
    const section = page.locator(`section[aria-labelledby="${book}-${chapter}-${word.partNumber}-heading"]`)
    expect(await section.locator('strong').allTextContents()).toContain(word.original)
  }
  const nav = page.getByRole('navigation', { name: 'Экзамены по главам' })
  const link = nav.getByRole('link', { name: 'Обратный экзамен по главе 19', exact: true })
  const href = await link.getAttribute('href')
  expect(href).toContain('scope=chapter')
  expect(href).toContain('mode=reverse')
  await expect(link.locator('..').getByRole('link', { name: /^Экзамен по главе 19 —/ })).toHaveCount(1)
  const lastSection = page.locator(`section[aria-labelledby="${book}-${chapter}-${lastPart}-heading"]`)
  await expect(lastSection.getByRole('link', { name: 'Обратный экзамен по главе', exact: true })).toHaveAttribute('href', href!)
  await link.click()
  await expect(page.getByRole('heading', { name: 'Обратный экзамен по главе', exact: true })).toBeVisible()
  await expect(page.getByText('Глава 19', { exact: true })).toBeVisible()
  const seen: string[] = []
  for (let i = 0; i < 20; i++) {
    await expect(page.locator('form > p')).toContainText(`Вопрос ${i + 1} из 20.`)
    const prompt = await page.locator('label[for="reverse-answer"]').innerText()
    const word = chapter19ReverseWords.find((entry) => entry.translation === prompt)
    expect(word).toBeDefined()
    seen.push(word!.original)
    await page.locator('#reverse-answer').fill(word!.original)
    await page.getByRole('button', { name: 'Ответить', exact: true }).click()
  }
  expect(new Set(seen).size).toBe(20)
  await expect(page.getByText('Оценка: 20/20.', { exact: true })).toBeVisible()
  await expect(page.locator('main > ol > li[data-reverse-points="1"]')).toHaveCount(20)
  await expect(page.locator('details')).toHaveCount(1)
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]')[0].answers.length, chapterKey)).toBe(20)
  expect(await page.evaluate((key) => localStorage.getItem(key), partKey)).toBeNull()
  await page.reload()
  await expect(page.locator('form > p')).toContainText('Вопрос 1 из 20.')
  await expect(page.locator('details')).toHaveCount(1)
  for (let i = 0; i < 20; i++) await page.getByRole('button', { name: 'Пропустить', exact: true }).click()
  await expect(page.getByText('Оценка: 0/20.', { exact: true })).toBeVisible()
  await expect(page.locator('details')).toHaveCount(2)
  await page.evaluate(() => { Math.random = () => 0 })
  await page.getByRole('button', { name: 'Пройти ещё раз', exact: true }).click()
  await expect(page.locator('label[for="reverse-answer"]')).toHaveText(chapter19ReverseWords[1].translation)
  await expect(page.locator('form > p')).toContainText('Вопрос 1 из 20.')
  await expect(page.locator('details')).toHaveCount(2)
  await page.goto(`/#words?book=${book}&chapter=${chapter}&part=${lastPart}&exam=1&mode=reverse`)
  await expect(page.getByRole('heading', { name: 'Экзамен (обратный)', exact: true })).toBeVisible()
  await expect(page.locator('form > p')).toContainText('Вопрос 1 из 10.')
  await expect(page.locator('details')).toHaveCount(0)
})
