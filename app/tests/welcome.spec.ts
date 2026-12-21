import { test, expect } from '@playwright/test'

test('welcome opens the actual catalog and returns', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Фантомас', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Фантомас', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Книги', exact: true })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: 'Le Pendu de Londres' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'La Fille de Fantômas' })).toBeVisible()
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
