import { test, expect } from '@playwright/test'

test('words page links open the complete exam word cloud and return to words', async ({ page }) => {
  await page.goto('/#words')
  const links = page.getByRole('link', { name: '3D-облако экзаменационных слов', exact: true })
  await expect(links).toHaveCount(2)
  const originals = await page.locator('main.catalog section ol li strong').allTextContents()
  expect(originals.length).toBeGreaterThan(0)
  const expected = Array.from(new Map(originals.map((word) => {
    const original = word.normalize('NFC').trim()
    return [original.toLocaleLowerCase('fr'), original]
  })).values()).sort()
  await links.first().click()
  await expect(page.getByRole('heading', { name: '3D-облако слов', exact: true })).toBeVisible()
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true')
  await page.getByRole('button', { name: 'Пауза', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Продолжить полёт', exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect((await page.locator('[data-cloud-words] li').allTextContents()).sort()).toEqual(expected)
  await page.getByRole('link', { name: 'К словам', exact: true }).click()
  await expect(links).toHaveCount(2)
  await links.last().click()
  await expect(page.getByRole('heading', { name: '3D-облако слов', exact: true })).toBeVisible()
})

test('direct cloud link respects reduced motion and fits a narrow screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#words?view=cloud')
  await expect(page.getByRole('button', { name: 'Продолжить полёт', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: '3D-облако слов', exact: true })).toBeVisible()
})

test('cloud entry links do not appear inside an exam', async ({ page }) => {
  await page.goto('/#words?exam=1')
  await expect(page.getByRole('link', { name: '3D-облако экзаменационных слов', exact: true })).toHaveCount(0)
})
