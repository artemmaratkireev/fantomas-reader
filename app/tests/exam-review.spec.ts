import { expect, test } from '@playwright/test'

const vocabulary = new Map([
  ['apparence', 'внешность, внешний вид'],
  ['gratis', 'бесплатно'],
  ['employés', 'служащие, сотрудники'],
  ['louche', 'подозрительный'],
  ['boniments', 'басни, обманная болтовня'],
  ['enquête', 'расследование'],
  ['deviné', 'догадались'],
  ['découvrir', 'выяснить, обнаружить'],
  ['atelier', 'ателье, мастерская'],
  ['maîtresse', 'любовница'],
])

test('Exam review highlights mistakes, separates retry button, and preserves history styling', async ({ page }) => {
  await page.goto('/#words?book=le-pendu-de-londres&chapter=le-pendu-de-londres-ch017&part=2&exam=1')
  for (let index = 0; index < 10; index++) {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Вопрос ${index + 1} из 10`)
    const word = (await page.locator('h2[lang="fr"]').innerText()).trim()
    const translation = vocabulary.get(word)
    expect(translation).toBeDefined()
    if (index === 0) {
      const options = page.getByRole('button', { name: /./ }).filter({ hasNotText: translation! })
      await options.first().click()
    } else {
      await page.getByRole('button', { name: translation!, exact: true }).click()
    }
  }
  await expect(page.getByRole('status')).toHaveText('Попытка сохранена в этом браузере.')
  const incorrect = page.locator('main > ol > li[data-answer-correct="false"]')
  await expect(incorrect).toHaveCount(1)
  await expect(incorrect.locator('span[lang="fr"]')).toHaveCSS('color', 'rgb(252, 165, 165)')
  await expect(incorrect.locator('span[lang="ru"]').first()).toHaveCSS('color', 'rgb(252, 165, 165)')
  await expect(incorrect.locator('span[lang="ru"]').last()).toHaveCSS('color', 'rgb(168, 232, 186)')
  const correct = page.locator('main > ol > li[data-answer-correct="true"]')
  await expect(correct).toHaveCount(9)
  await expect(correct.first().locator('span[lang="fr"]')).toHaveCSS('color', 'rgb(255, 255, 255)')
  const button = await page.getByRole('button', { name: 'Пройти ещё раз', exact: true }).boundingBox()
  const heading = await page.getByRole('heading', { name: 'Разбор ответов', exact: true }).boundingBox()
  expect(button).not.toBeNull()
  expect(heading).not.toBeNull()
  expect(heading!.y - (button!.y + button!.height)).toBeGreaterThanOrEqual(31)
  await page.reload()
  await page.locator('summary').click()
  await expect(page.locator('details li[data-answer-correct="false"] span[lang="fr"]')).toHaveCSS('color', 'rgb(252, 165, 165)')
})
