import { test, expect } from '@playwright/test'

const CH15_PART1 = '/#books/le-pendu-de-londres/chapters/le-pendu-de-londres-ch015/parts/1'

test('ToC links to Chapter 15 and renders navigator with spec colors, 20pt, and no #label', async ({ page }) => {
  await page.goto('/#books/le-pendu-de-londres')
  await page.getByRole('link', { name: '15 – SERA PENDU PAR LE COU…', exact: true }).click()
  await page.getByRole('link', { name: 'Навигатор', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Часть 1 из 21' })).toBeVisible()
  await expect(page.locator('#label')).toHaveCount(0)
  await expect(page.locator('#count')).toHaveText('Фрагмент 1 из 22 · кадр 1 из 3')

  const textEl = page.locator('#text')
  await expect(textEl).toHaveAttribute('lang', 'fr')
  const stylesFr = await textEl.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { color: cs.color, fontSize: parseFloat(cs.fontSize) }
  })
  expect(stylesFr.color).toBe('rgb(255, 255, 255)')
  // 20pt === 26.6667px at 96dpi
  expect(stylesFr.fontSize).toBeGreaterThan(26)

  // Step to pronunciation frame
  await page.locator('#next').click()
  await expect(page.locator('#count')).toHaveText('Фрагмент 1 из 22 · кадр 2 из 3')
  await expect(textEl).toHaveAttribute('lang', 'ru')
  const colorPron = await textEl.evaluate((el) => getComputedStyle(el).color)
  expect(colorPron).toBe('rgb(139, 213, 255)')

  // Step to translation frame
  await page.locator('#next').click()
  await expect(page.locator('#count')).toHaveText('Фрагмент 1 из 22 · кадр 3 из 3')
  const colorRu = await textEl.evaluate((el) => getComputedStyle(el).color)
  expect(colorRu).toBe('rgb(168, 232, 186)')

  // Contextual note and connection details
  await expect(page.locator('#note')).not.toBeEmpty()
  const details = page.locator('details.connection-details')
  await details.locator('summary').click()
  await expect(details.locator('li')).toHaveCount(3)
})

test('part selection, next/prev part, last part 21, and return to ToC', async ({ page }) => {
  await page.goto(CH15_PART1)
  await expect(page.getByRole('heading', { name: 'Часть 1 из 21' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Предыдущая часть' })).toBeDisabled()

  await page.getByRole('button', { name: 'Следующая часть' }).click()
  await expect(page.getByRole('heading', { name: 'Часть 2 из 21' })).toBeVisible()

  await page.getByRole('combobox', { name: 'Выбор части' }).selectOption('21')
  await expect(page.getByRole('heading', { name: 'Часть 21 из 21' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Следующая часть' })).toBeDisabled()

  await page.getByRole('link', { name: 'К оглавлению' }).click()
  await expect(page.getByRole('heading', { name: 'Le Pendu de Londres', exact: true })).toBeVisible()
})

test('direct URL, reload, and scene break in Part 20', async ({ page }) => {
  await page.goto('/#books/le-pendu-de-londres/chapters/le-pendu-de-londres-ch015/parts/20')
  await expect(page.getByRole('heading', { name: 'Часть 20 из 21' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Часть 20 из 21' })).toBeVisible()

  await page.locator('#mode').selectOption('fr')
  for (let i = 0; i < 7; i += 1) {
    await page.locator('#next').click()
  }
  await expect(page.locator('#count')).toHaveText('Фрагмент 8 из 22 · кадр 1 из 1')
  await expect(page.locator('.scene-break')).toHaveText('***')
})

test('invalid chapter and part IDs show recovery route', async ({ page }) => {
  await page.goto('/#books/le-pendu-de-londres/chapters/unknown-ch/parts/1')
  await expect(page.getByRole('heading', { name: 'Глава не найдена' })).toBeVisible()
  await page.getByRole('link', { name: 'К оглавлению' }).click()
  await expect(page.getByRole('heading', { name: 'Le Pendu de Londres', exact: true })).toBeVisible()

  await page.goto('/#books/le-pendu-de-londres/chapters/le-pendu-de-londres-ch015/parts/99')
  await expect(page.getByRole('heading', { name: 'Часть не найдена' })).toBeVisible()
})

test('display modes, keyboard controls, and word hints from SQLite', async ({ page }) => {
  await page.goto(CH15_PART1)
  await expect(page.locator('#count')).toHaveText('Фрагмент 1 из 22 · кадр 1 из 3')

  // Pair mode
  await page.locator('#mode').selectOption('pair')
  await expect(page.locator('#count')).toHaveText('Фрагмент 1 из 22 · кадр 1 из 2')

  // Keyboard ArrowRight / ArrowLeft / Space
  await page.locator('h1').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#count')).toHaveText('Фрагмент 1 из 22 · кадр 2 из 2')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#count')).toHaveText('Фрагмент 1 из 22 · кадр 1 из 2')
  await page.keyboard.press('Space')
  await expect(page.locator('#pause')).toHaveText('Продолжить')
  await page.keyboard.press('Space')
  await expect(page.locator('#pause')).toHaveText('Пауза')

  // Word hint dialog
  await page.locator('#text .word').first().click()
  const dialog = page.locator('#hint')
  await expect(dialog).toBeVisible()
  await expect(page.locator('#hw')).toHaveText('Hé')
  await expect(page.locator('#hp')).not.toBeEmpty()
  await expect(page.locator('#hm')).not.toBeEmpty()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()

  // Close via button
  await page.locator('#text .word').nth(1).click()
  await expect(dialog).toBeVisible()
  await page.locator('#close').click()
  await expect(dialog).not.toBeVisible()
})

test('mobile viewport has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(CH15_PART1)
  await expect(page.getByRole('heading', { name: 'Часть 1 из 21' })).toBeVisible()
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  expect(fits).toBe(true)
})
