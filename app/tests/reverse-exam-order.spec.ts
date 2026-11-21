import { expect, test, type Page } from '@playwright/test'

async function completeAttempt(page: Page, size: number) {
  const prompts: string[] = []
  const label = page.locator('label[for="reverse-answer"]')
  for (let i = 0; i < size; i++) {
    await expect(page.locator('form > p')).toContainText(`Вопрос ${i + 1} из ${size}.`)
    const prompt = (await label.innerText()).trim()
    prompts.push(prompt)
    await page.locator('#reverse-answer').fill('test')
    await expect(label).toHaveText(prompt)
    await page.getByRole('button', { name: 'Пропустить', exact: true }).click()
  }
  await expect(page.getByRole('button', { name: 'Пройти ещё раз', exact: true })).toBeVisible()
  return prompts
}

test('Every available reverse exam shuffles on entry and restart without losing words or history', async ({ page }) => {
  test.setTimeout(180_000)
  await page.goto('/#words')
  await expect(page.getByRole('heading', { name: 'Слова', exact: true })).toBeVisible()
  const links = await page.getByRole('link', { name: 'Экзамен (обратный)', exact: true }).evaluateAll(nodes => nodes.map(node => node.getAttribute('href')!))
  expect(links.length).toBeGreaterThan(0)
  for (const link of links) {
    await page.goto('/#words')
    await expect(page.getByRole('heading', { name: 'Слова', exact: true })).toBeVisible()
    const source = await page.locator('section').filter({ has: page.locator(`a[href="${link}"]`) }).locator('li > div[lang="ru"]:last-child').allTextContents()
    expect(source).toHaveLength(10)
    await page.evaluate(() => { Math.random = () => 0 })
    await page.goto(`/${link}`)
    const first = await completeAttempt(page, source.length)
    expect([...first].sort()).toEqual([...source].sort())
    expect(first).not.toEqual(source)
    const saved = await page.locator('details').first().locator('li').allTextContents()
    await page.evaluate(() => { Math.random = () => 0.999999 })
    await page.getByRole('button', { name: 'Пройти ещё раз', exact: true }).click()
    const second = await completeAttempt(page, source.length)
    expect(second).toEqual(source)
    expect(second).not.toEqual(first)
    await expect(page.locator('details')).toHaveCount(2)
    expect(await page.locator('details').nth(1).locator('li').allTextContents()).toEqual(saved)
    await page.getByRole('link', { name: 'К словам этой части', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Слова', exact: true })).toBeVisible()
    await page.evaluate(() => { Math.random = () => 0 })
    await page.goto(`/${link}`)
    await expect(page.locator('label[for="reverse-answer"]')).toHaveText(first[0]!)
    await expect(page.locator('details')).toHaveCount(2)
  }
})
