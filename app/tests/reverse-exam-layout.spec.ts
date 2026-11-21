import { expect, test } from '@playwright/test'

const url = '/#words?book=le-pendu-de-londres&chapter=le-pendu-de-londres-ch017&part=2&exam=1&mode=reverse'
const vocabulary = new Map([
  ['внешность, внешний вид', 'apparence'],
  ['бесплатно', 'gratis'],
  ['служащие, сотрудники', 'employés'],
  ['подозрительный', 'louche'],
  ['басни, обманная болтовня', 'boniments'],
  ['расследование', 'enquête'],
  ['догадались', 'deviné'],
  ['выяснить, обнаружить', 'découvrir'],
  ['ателье, мастерская', 'atelier'],
  ['любовница', 'maîtresse'],
])

for (const width of [320, 390, 1280]) {
  test(`Reverse exam input and separate buttons fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(url)
    const input = page.locator('#reverse-answer')
    const label = page.locator('label[for="reverse-answer"]')
    const skip = page.getByRole('button', { name: 'Пропустить', exact: true })
    const submit = page.getByRole('button', { name: 'Ответить', exact: true })
    await expect(input).toBeVisible()
    await expect(skip).toBeVisible()
    await expect(submit).toBeDisabled()
    const fontSize = await label.evaluate((node) => getComputedStyle(node).fontSize)
    await expect(input).toHaveCSS('font-size', fontSize)
    expect(parseFloat(fontSize)).toBeGreaterThanOrEqual(20)
    const inputBox = await input.boundingBox()
    for (const control of [skip, submit]) {
      const box = await control.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.y).toBeGreaterThanOrEqual(inputBox!.y + inputBox!.height + 11)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    const prompt = (await label.innerText()).trim()
    const original = vocabulary.get(prompt)
    expect(original).toBeDefined()
    await input.fill(original!)
    await expect(submit).toBeEnabled()
    await input.press('Enter')
    await expect(page.locator('form > p')).toContainText('Вопрос 2 из 10')
    await expect(label).not.toHaveText(prompt)
  })
}

test('Reverse review colors errors red, half-errors yellow, and preserves history', async ({ page }) => {
  await page.goto(url)
  const input = page.locator('#reverse-answer')
  const seen = new Set<string>()
  for (let i = 0; i < vocabulary.size; i++) {
    const prompt = (await page.locator('label[for="reverse-answer"]').innerText()).trim()
    const original = vocabulary.get(prompt)
    expect(original).toBeDefined()
    expect(seen.has(prompt)).toBe(false)
    seen.add(prompt)
    if (original === 'employés') {
      await page.getByRole('button', { name: 'Пропустить', exact: true }).click()
    } else {
      await input.fill(original === 'apparence' ? 'zzzzzz' : original === 'gratis' ? 'grati' : original!)
      await page.getByRole('button', { name: 'Ответить', exact: true }).click()
    }
  }
  await expect(page.getByText('Оценка: 7.5/10.', { exact: true })).toBeVisible()
  const wrong = page.locator('main > ol > li[data-reverse-points="0"]')
  const half = page.locator('main > ol > li[data-reverse-points="0.5"]')
  const correct = page.locator('main > ol > li[data-reverse-points="1"]')
  await expect(wrong).toHaveCount(2)
  await expect(half).toHaveCount(1)
  await expect(correct).toHaveCount(7)
  const skipped = wrong.filter({ has: page.locator('[data-review-role="expected"]').filter({ hasText: /^employés$/ }) })
  await expect(wrong.first().locator('[data-review-role="input"]')).toHaveCSS('color', 'rgb(252, 165, 165)')
  await expect(skipped.locator('[data-review-role="input"]')).toHaveText('—')
  await expect(half.locator('[data-review-role="input"]')).toHaveCSS('color', 'rgb(253, 224, 71)')
  await expect(correct.first().locator('[data-review-role="input"]')).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(half.locator('[data-review-role="expected"]')).toHaveCSS('color', 'rgb(168, 232, 186)')
  const button = await page.getByRole('button', { name: 'Пройти ещё раз', exact: true }).boundingBox()
  const heading = await page.getByRole('heading', { name: 'Разбор ответов', exact: true }).boundingBox()
  expect(heading!.y - (button!.y + button!.height)).toBeGreaterThanOrEqual(31)
  await page.reload()
  await page.locator('summary').click()
  await expect(page.locator('details li[data-reverse-points="0.5"] [data-review-role="input"]')).toHaveCSS('color', 'rgb(253, 224, 71)')
  await expect(page.locator('details li[data-reverse-points="0"]').first().locator('[data-review-role="input"]')).toHaveCSS('color', 'rgb(252, 165, 165)')
})
