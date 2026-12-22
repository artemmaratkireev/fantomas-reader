import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../../content/translations/la-fille-de-fantomas/ru/09-parole-dhonnete-homme-de-fantomas.ru.md', import.meta.url), 'utf8')
const expected = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/^##[^\n]*\n+/, '').trim().split(/\s+/u)
const url = '/#books/la-fille-de-fantomas/chapters/la-fille-de-fantomas-ch009/speed-ru'

test('La Fille de Fantomas chapter 9 translation asset contains the complete translation body', async ({ request }) => {
  const response = await request.get('/speed/fille-chapter9-ru.json')
  expect(response.ok()).toBe(true)
  const paragraphs = await response.json() as string[]
  expect(paragraphs.join(' ').split(/\s+/u)).toEqual(expected)
})

test('La Fille de Fantomas chapter 9 translation pages cover the text exactly and fit inside the frame', async ({ page }) => {
  test.setTimeout(120_000)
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
