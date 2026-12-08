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
  // Reinstall before application startup on every document; sessionStorage survives navigation.
  await page.addInitScript(() => {
    Math.random = () => Number(sessionStorage.getItem('reverse-exam-test-rng') ?? '0.999999')
  })
  await page.goto('/#words')
  await expect(page.getByRole('heading', { name: 'Слова', exact: true }).first()).toBeVisible()
  const links = await page.getByRole('link', { name: 'Экзамен (обратный)', exact: true }).evaluateAll(nodes => nodes.map(node => node.getAttribute('href')!))
  expect(links.length).toBeGreaterThan(0)
  // The test visits every part exam three times, so its duration grows with every published part.
  test.setTimeout(Math.max(180_000, 60_000 + links.length * 10_000))
  for (const link of links) {
    await test.step(link, async () => {
      await page.goto('/#words')
      await expect(page.getByRole('heading', { name: 'Слова', exact: true })).toBeVisible()
      // Identity shuffle establishes the reverse exam's own baseline, not the forward vocabulary.
      await page.evaluate(() => sessionStorage.setItem('reverse-exam-test-rng', '0.999999'))
      await page.goto(`/${link}`)
      expect(await page.evaluate(() => Math.random())).toBe(0.999999)
      const first = await completeAttempt(page, 10)
      const saved = await page.locator('details').first().locator('li').allTextContents()
      // Direct review rows only: exclude nested answer lists in attempt history.
      const currentExpected = page.locator('main > ol > li[data-reverse-points] > [data-review-role="expected"]')
      await expect(currentExpected).toHaveCount(10)
      const expectedWords = await currentExpected.allTextContents()
      expect(new Set(expectedWords).size).toBe(10)
      // Zero draws in Fisher-Yates rotate the baseline one position to the left.
      const rotated = [...first.slice(1), first[0]!]
      await page.evaluate(() => sessionStorage.setItem('reverse-exam-test-rng', '0'))
      expect(await page.evaluate(() => Math.random())).toBe(0)
      await page.getByRole('button', { name: 'Пройти ещё раз', exact: true }).click()
      const second = await completeAttempt(page, 10)
      expect(second).toEqual(rotated)
      expect(second).not.toEqual(first)
      expect([...second].sort()).toEqual([...first].sort())
      await expect(currentExpected).toHaveCount(10)
      const secondWords = await currentExpected.allTextContents()
      expect(secondWords).toEqual([...expectedWords.slice(1), expectedWords[0]!])
      await expect(page.locator('details')).toHaveCount(2)
      expect(await page.locator('details').nth(1).locator('li').allTextContents()).toEqual(saved)
      await page.getByRole('link', { name: 'К словам этой части', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Слова', exact: true })).toBeVisible()
      await page.goto(`/${link}`)
      expect(await page.evaluate(() => Math.random())).toBe(0)
      const third = await completeAttempt(page, 10)
      expect(third).toEqual(rotated)
      await expect(currentExpected).toHaveCount(10)
      expect(await currentExpected.allTextContents()).toEqual(secondWords)
      await expect(page.locator('details')).toHaveCount(3)
      expect(await page.locator('details').nth(2).locator('li').allTextContents()).toEqual(saved)
    })
  }
})
