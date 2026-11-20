import { expect, test } from '@playwright/test'
import { chapter17ContinuationVocabulary } from '../src/lib/chapter17ContinuationVocabulary'

const book = 'le-pendu-de-londres'
const chapter = `${book}-ch017`
for (const part of chapter17ContinuationVocabulary) {
  const number = part.partNumber
  const reading = `/#books/${book}/chapters/${chapter}/parts/${number}`
  const words = `/#words?book=${book}&chapter=${chapter}&part=${number}`
  test(`Part ${number}: all 22 fragments have three layers and working hints`, async ({ page }) => {
    await page.goto(reading)
    await expect(page.getByRole('heading', { name: `Часть ${number} из 4`, exact: true })).toBeVisible()
    await page.locator('#pause').click()
    for (let index = 1; index <= 22; index++) {
      await expect(page.locator('#count')).toContainText(`Фрагмент ${index} из 22 · кадр 1 из 3`)
      await expect(page.locator('#text')).toHaveClass(/nav-text-fr/)
      await page.locator('.word').first().click()
      await expect(page.locator('#hp')).not.toHaveText('—')
      await expect(page.locator('#hm')).not.toContainText('Нет подсказки')
      await page.locator('#close').click()
      await page.locator('#next').click()
      await expect(page.locator('#text')).toHaveClass(/nav-text-pron/)
      await expect(page.locator('#text')).not.toBeEmpty()
      await page.locator('#next').click()
      await expect(page.locator('#text')).toHaveClass(/nav-text-ru/)
      await expect(page.locator('#text')).not.toBeEmpty()
      await expect(page.locator('#note')).not.toBeEmpty()
      if (index < 22) await page.locator('#next').click()
    }
    await page.getByRole('link', { name: 'Слова этой части', exact: true }).click()
    const section = page.locator('section').filter({ has: page.getByRole('heading', { name: `Глава 17 · Часть ${number} · 10 слов`, exact: true }) })
    await expect(section.getByRole('link', { name: 'Экзамен (прямой)', exact: true })).toBeVisible()
    await expect(section.getByRole('link', { name: 'Экзамен (обратный)', exact: true })).toBeVisible()
  })
  test(`Part ${number}: forward exam scores 10/10 and saves history`, async ({ page }) => {
    await page.goto(`${words}&exam=1`)
    for (let index = 0; index < 10; index++) {
      await expect(page.getByRole('heading', { level: 1 })).toContainText(`Вопрос ${index + 1} из 10`)
      const word = (await page.locator('h2[lang="fr"]').innerText()).trim()
      const entry = part.words.find((entry) => entry.original === word)
      expect(entry).toBeDefined()
      await page.getByRole('button', { name: entry!.translation, exact: true }).click()
    }
    await expect(page.getByText('Правильных ответов: 10 из 10. Неправильных: 0. Оценка: 10/10.', { exact: true })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Попытка сохранена в этом браузере.')
    await page.reload()
    await expect(page.locator('summary')).toContainText('правильных ответов: 10 из 10')
  })
  test(`Part ${number}: reverse exam scores 10/10 and keeps its own history`, async ({ page }) => {
    await page.goto(`${words}&exam=1&mode=reverse`)
    await expect(page.getByRole('heading', { name: 'Экзамен (обратный)', exact: true })).toBeVisible()
    for (const entry of part.words) {
      await page.getByLabel(entry.translation, { exact: true }).fill(entry.original)
      await page.getByRole('button', { name: 'Ответить', exact: true }).click()
    }
    await expect(page.getByText('Оценка: 10/10.', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.locator('summary')).toContainText('10/10')
    await page.goto(`/#words?book=${book}&chapter=${chapter}&part=${number === 3 ? 4 : 3}&exam=1&mode=reverse`)
    await expect(page.getByText('Пока нет завершённых попыток.', { exact: true })).toBeVisible()
  })
}

test('Chapter 17 navigates from part 2 through part 4, without an unpublished part 5', async ({ page }) => {
  await page.goto(`/#books/${book}/chapters/${chapter}/parts/2`)
  await expect(page.getByRole('heading', { name: 'Часть 2 из 4', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Следующая часть', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Часть 3 из 4', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Следующая часть', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Часть 4 из 4', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Следующая часть', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Предыдущая часть', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Часть 3 из 4', exact: true })).toBeVisible()
})
