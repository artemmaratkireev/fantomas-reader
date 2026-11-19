import { expect, test } from '@playwright/test'

test('Chapter 17 opens with only Part 1 and shows reading layers and hints', async ({ page }) => {
  const book = 'le-pendu-de-londres'
  await page.goto(`/#books/${book}`)
  await page.getByRole('link', { name: /^17 – UN NÈGRE/ }).click()
  await expect(page.getByRole('heading', { name: 'Часть 1 из 1' })).toBeVisible()
  await expect(page.getByLabel('Выбор части').locator('option')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Следующая часть' })).toBeDisabled()
  await page.locator('#pause').click()
  await page.locator('.word').filter({ hasText: /^bénéfices$/ }).click()
  await expect(page.locator('#hm')).toContainText('прибыль')
  await page.locator('#close').click()
  await page.locator('#next').click()
  await expect(page.locator('#text')).toHaveClass(/pron/)
  await page.locator('#next').click()
  await expect(page.locator('#text')).toContainText('вы в прибыли')
  await expect(page.locator('#note')).toContainText('предположение')
  await page.goto(`/#books/${book}/chapters/${book}-ch017/parts/2`)
  await expect(page.getByRole('heading', { name: 'Часть не найдена' })).toBeVisible()
})
