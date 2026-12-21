import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../../content/translations/le-pendu-de-londres/ru/27-les-petits-benefices-du-bourreau.ru.md', import.meta.url), 'utf8')
const expected = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/^##[^\n]*\n+/, '').trim().split(/\s+/u)
const bookUrl = '/#books/le-pendu-de-londres'
const url = '/#books/le-pendu-de-londres/chapters/le-pendu-de-londres-ch027/speed-ru'

test('chapter 27 translation asset contains the complete translation body', async ({ request }) => {
  const response = await request.get('/speed/chapter27-ru.json')
  expect(response.ok()).toBe(true)
  const paragraphs = await response.json() as string[]
  expect(paragraphs.join(' ').split(/\s+/u)).toEqual(expected)
})

test('translation mode link sits next to the original speed-reading link', async ({ page }) => {
  await page.goto(bookUrl)
  await page.getByRole('link', { name: /27/ }).first().click()
  await expect(page.getByRole('link', { name: 'Скорочтение', exact: true })).toHaveCount(1)
  await page.getByRole('link', { name: 'Скорочтение: перевод', exact: true }).click()
  await expect(page).toHaveURL(/ch027\/speed-ru$/)
  await expect(page.getByTestId('speed-page')).toHaveAttribute('data-start', '0')
})

test('chapter 27 translation pages cover the text exactly and fit inside the frame', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  const text = page.getByTestId('speed-page')
  await expect(text).toContainText(expected.slice(0, 2).join(' '))
  await expect(page.locator('.speed-inside')).toHaveAttribute('lang', 'ru')
  const collected: string[] = []
  const next = page.getByRole('button', { name: 'Следующая страница' })
  for (let i = 0; i < expected.length; i++) {
    const start = Number(await text.getAttribute('data-start'))
    expect(start).toBe(collected.length)
    collected.push(...(await text.locator('p').allTextContents()).flatMap((p) => p.split(/\s+/u)))
    expect(await text.evaluate((el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true)
    if (await next.isDisabled()) break
    const end = await text.getAttribute('data-end')
    await next.click()
    await expect(text).toHaveAttribute('data-start', end!)
  }
  expect(collected).toEqual(expected)
  await expect(next).toBeDisabled()
})
