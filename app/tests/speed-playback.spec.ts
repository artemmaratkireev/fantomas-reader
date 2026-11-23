import { expect, test } from '@playwright/test'

const url = '/#books/le-pendu-de-londres/chapters/le-pendu-de-londres-ch018/speed'

test.beforeEach(async ({ page }) => {
  await page.goto(url)
  await expect(page.getByTestId('speed-page')).toContainText('Sur le quai de Victoria Station')
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  })
  await page.clock.install()
})

test('only one green word, 500ms steps, pause and resume', async ({ page }) => {
  const text = page.getByTestId('speed-page')
  const active = text.locator('.speed-word-active')
  await expect(active).toHaveCount(0)
  await page.getByRole('button', { name: 'Пуск', exact: true }).click()
  await expect(active).toHaveCount(1)
  await expect(active).toHaveText('Sur')
  await expect(active).toHaveCSS('color', 'rgb(168, 232, 186)')
  await expect(active).toHaveCSS('text-shadow', 'none')
  await page.clock.runFor(500)
  await expect(active).toHaveCount(1)
  await expect(active).toHaveText('le')
  await expect(text.locator('.speed-word').first()).toHaveCSS('color', 'rgb(255, 255, 255)')
  await page.getByRole('button', { name: 'Пауза', exact: true }).click()
  const index = await active.getAttribute('data-word-index')
  await page.clock.runFor(1500)
  await expect(active).toHaveAttribute('data-word-index', index!)
  await page.getByRole('button', { name: 'Пуск', exact: true }).click()
  await page.clock.runFor(500)
  await expect(active).toHaveCount(1)
  await expect(active).toHaveText('quai')
})

test('stops at the end of the page, can restart, and resets on navigation', async ({ page }) => {
  const text = page.getByTestId('speed-page')
  const active = text.locator('.speed-word-active')
  const words = await text.locator('.speed-word').evaluateAll((nodes) => nodes
    .filter((node) => /[\p{L}\p{N}]/u.test(node.textContent ?? ''))
    .map((node) => ({ text: node.textContent ?? '', index: node.getAttribute('data-word-index')! })))
  expect(words.length).toBeGreaterThan(1)
  const start = await text.getAttribute('data-start')
  await page.getByRole('button', { name: 'Пуск', exact: true }).click()
  // Each React update installs the next timeout; wait for that word before advancing again.
  for (let index = 0; index < words.length; index++) {
    if (index > 0) await page.clock.runFor(500)
    await expect(active).toHaveCount(1)
    await expect(active).toHaveAttribute('data-word-index', words[index].index)
    await expect(active).toHaveText(words[index].text)
  }
  await page.clock.runFor(500)
  await expect(page.getByRole('button', { name: 'Пуск', exact: true })).toBeVisible()
  await expect(active).toHaveCount(1)
  await expect(active).toHaveText(words.at(-1)!.text)
  await expect(text).toHaveAttribute('data-start', start!)
  await page.clock.runFor(1500)
  await expect(active).toHaveAttribute('data-word-index', words.at(-1)!.index)
  await expect(text).toHaveAttribute('data-start', start!)
  await page.getByRole('button', { name: 'Пуск', exact: true }).click()
  await expect(active).toHaveText('Sur')
  await page.getByRole('button', { name: 'Следующая страница' }).click()
  await expect(active).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Пуск', exact: true })).toBeVisible()
  await page.clock.runFor(1500)
  await expect(active).toHaveCount(0)
})

test('font change stops playback and clears highlighting', async ({ page }) => {
  const active = page.getByTestId('speed-page').locator('.speed-word-active')
  await page.getByRole('button', { name: 'Пуск', exact: true }).click()
  await expect(active).toHaveCount(1)
  await page.getByLabel('Размер шрифта').selectOption('24')
  await page.clock.runFor(1000)
  await expect(active).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Пуск', exact: true })).toBeVisible()
})
