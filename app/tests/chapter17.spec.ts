import { expect, test } from '@playwright/test'

const book = 'le-pendu-de-londres'
const chapter = `${book}-ch017`
const part2 = `/#books/${book}/chapters/${chapter}/parts/2`
const words2 = `/#words?book=${book}&chapter=${chapter}&part=2`
const vocabulary = [
  ['apparence', 'внешность, внешний вид'],
  ['gratis', 'бесплатно'],
  ['employés', 'служащие, сотрудники'],
  ['louche', 'подозрительный'],
  ['boniments', 'басни, обманная болтовня'],
  ['enquête', 'расследование'],
  ['deviné', 'догадались'],
  ['découvrir', 'выяснить, обнаружить'],
  ['atelier', 'ателье, мастерская'],
  ['maîtresse', 'любовница'],
] as const

type Release = { chapters: { bookId: string; chapterId: string; partCount: number }[] }
let partCount: number

test.beforeEach(async ({ request }) => {
  const response = await request.get('/content-release.json')
  expect(response.ok()).toBe(true)
  const release = await response.json() as Release
  const metadata = release.chapters.find((entry) => entry.bookId === book && entry.chapterId === chapter)
  expect(metadata).toBeDefined()
  partCount = metadata!.partCount
  expect(Number.isInteger(partCount)).toBe(true)
  expect(partCount).toBeGreaterThanOrEqual(3)
})

test('Chapter 17 exposes its released parts and preserves Part 1 reading layers', async ({ page }) => {
  await page.goto(`/#books/${book}`)
  await page.getByRole('link', { name: /^17 – UN NÈGRE/ }).click()
  await page.getByRole('link', { name: 'Навигатор', exact: true }).click()
  await expect(page.getByRole('heading', { name: `Часть 1 из ${partCount}`, exact: true })).toBeVisible()
  await expect(page.getByLabel('Выбор части').locator('option')).toHaveCount(partCount)
  await expect(page.getByRole('button', { name: 'Следующая часть' })).toBeEnabled()
  await page.locator('#pause').click()
  await page.locator('.word').filter({ hasText: /^bénéfices$/ }).click()
  await expect(page.locator('#hm')).toContainText('прибыль')
  await page.locator('#close').click()
  await page.locator('#next').click()
  await expect(page.locator('#text')).toHaveClass(/pron/)
  await page.locator('#next').click()
  await expect(page.locator('#text')).toContainText('вы в прибыли')
  await expect(page.locator('#note')).toContainText('предположение')
  await page.goto(`/#books/${book}/chapters/${chapter}/parts/${partCount + 1}`)
  await expect(page.getByRole('heading', { name: 'Часть не найдена' })).toBeVisible()
})

test('Every released Chapter 17 part opens and respects navigation boundaries', async ({ page }) => {
  for (let number = 1; number <= partCount; number++) {
    await page.goto(`/#books/${book}/chapters/${chapter}/parts/${number}`)
    await expect(page.getByRole('heading', { name: `Часть ${number} из ${partCount}`, exact: true })).toBeVisible()
    await expect(page.getByLabel('Выбор части')).toHaveValue(String(number))
    await expect(page.getByLabel('Выбор части').locator('option')).toHaveCount(partCount)
    const pause = page.locator('#pause')
    await expect(pause).toHaveText(/^(Пауза|Продолжить)$/)
    if ((await pause.innerText()).trim() === 'Пауза') await pause.click()
    await expect(pause).toHaveText('Продолжить')
    await expect(page.locator('#count')).toContainText('Фрагмент 1 из 22')
    await expect(page.locator('#text .word').first()).toBeVisible()
    const previous = page.getByRole('button', { name: 'Предыдущая часть' })
    const next = page.getByRole('button', { name: 'Следующая часть' })
    if (number === 1) await expect(previous).toBeDisabled()
    else await expect(previous).toBeEnabled()
    if (number === partCount) await expect(next).toBeDisabled()
    else await expect(next).toBeEnabled()
  }
})

test('Part 2 opens with reading layers and a clickable hint', async ({ page }) => {
  await page.goto(part2)
  await expect(page.getByRole('heading', { name: `Часть 2 из ${partCount}`, exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Следующая часть' })).toBeEnabled()
  await page.locator('#pause').click()
  await expect(page.locator('#text')).toContainText('qui vous a dit')
  await page.locator('.word').filter({ hasText: /^police$/ }).click()
  await expect(page.locator('#hm')).toContainText('полиция')
  await page.locator('#close').click()
  await page.locator('#next').click()
  await expect(page.locator('#text')).toHaveClass(/pron/)
  await page.locator('#next').click()
  await expect(page.locator('#text')).toContainText('кто вам сказал')
  await expect(page.locator('#note')).toContainText('согласование времён')
})

test('Part 3 is reachable from Part 2 and has reading layers and a contextual hint', async ({ page }) => {
  await page.goto(part2)
  await page.getByRole('button', { name: 'Следующая часть' }).click()
  await expect(page).toHaveURL(new RegExp(`/parts/3$`))
  await expect(page.getByRole('heading', { name: `Часть 3 из ${partCount}`, exact: true })).toBeVisible()
  await expect(page.getByLabel('Выбор части').locator('option')).toHaveCount(partCount)
  if (partCount === 3) await expect(page.getByRole('button', { name: 'Следующая часть' })).toBeDisabled()
  else await expect(page.getByRole('button', { name: 'Следующая часть' })).toBeEnabled()
  await page.locator('#pause').click()
  await expect(page.locator('#text')).toContainText('De ce pauvre Garrick')
  await page.locator('.word').filter({ hasText: /^vient$/ }).click()
  await expect(page.locator('#hm')).toContainText('только что')
  await page.locator('#close').click()
  await page.locator('#next').click()
  await expect(page.locator('#text')).toHaveClass(/pron/)
  await page.locator('#next').click()
  await expect(page.locator('#text')).toContainText('приговорил к повешению')
  await expect(page.locator('#note')).toContainText('Venir de')
})

test('Part 2 forward exam completes and saves ten correct answers', async ({ page }) => {
  await page.goto(`${words2}&exam=1`)
  for (let i = 0; i < vocabulary.length; i++) {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Вопрос ${i + 1} из 10`)
    const word = (await page.locator('h2[lang="fr"]').innerText()).trim()
    const entry = vocabulary.find(([original]) => original === word)
    expect(entry).toBeDefined()
    await page.getByRole('button', { name: entry![1], exact: true }).click()
  }
  await expect(page.getByText('Правильных ответов: 10 из 10. Неправильных: 0. Оценка: 10/10.', { exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Попытка сохранена в этом браузере.')
  await page.reload()
  await expect(page.locator('summary')).toContainText('правильных ответов: 10 из 10')
})

test('Part 2 reverse exam uses its own words and persists its history', async ({ page }) => {
  await page.goto(words2)
  const section = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Глава 17 · Часть 2 · 10 слов', exact: true }) })
  await expect(section.getByRole('link', { name: 'Экзамен (прямой)', exact: true })).toBeVisible()
  await section.getByRole('link', { name: 'Экзамен (обратный)', exact: true })).click()
  const seen = new Set<string>()
  for (let i = 0; i < vocabulary.length; i++) {
    const prompt = (await page.locator('label[for="reverse-answer"]').innerText()).trim()
    const entry = vocabulary.find(([, translation]) => translation === prompt)
    expect(entry).toBeDefined()
    expect(seen.has(prompt)).toBe(false)
    seen.add(prompt)
    await page.getByLabel(prompt, { exact: true }).fill(entry![0])
    await page.getByRole('button', { name: 'Ответить', exact: true }).click()
  }
  await expect(page.getByText('Оценка: 10/10.', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.locator('summary')).toContainText('10/10')
  await page.goto(`/#words?book=${book}&chapter=${chapter}&part=1&exam=1&mode=reverse`)
  await expect(page.getByText('Пока нет завершённых попыток.', { exact: true })).toBeVisible()
})
