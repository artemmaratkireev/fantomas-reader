import { test, expect } from '@playwright/test'

test('words arrow scrolls to the bottom and back to the top', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#words')
  const down = page.getByRole('button', { name: 'В конец страницы', exact: true })
  await expect(down).toBeVisible()
  await expect(down).toBeEnabled()
  await down.click()
  const up = page.getByRole('button', { name: 'В начало страницы', exact: true })
  await expect(up).toBeVisible()
  await expect.poll(() => page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement
    return root.scrollHeight - window.innerHeight - window.scrollY
  })).toBeLessThanOrEqual(32)
  await up.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await expect(down).toBeVisible()
})

test('arrow direction also follows manual scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#words')
  await expect(page.getByRole('button', { name: 'В конец страницы', exact: true })).toBeVisible()
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  await expect(page.getByRole('button', { name: 'В начало страницы', exact: true })).toBeVisible()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(page.getByRole('button', { name: 'В конец страницы', exact: true })).toBeVisible()
})

test('words scroll control is absent outside the words list', async ({ page }) => {
  for (const hash of ['#books', '#words?exam=1', '#words?view=cloud']) {
    await page.goto(`/${hash}`)
    await expect(page.getByRole('button', { name: /^В (начало|конец) страницы$/ })).toHaveCount(0)
  }
})
