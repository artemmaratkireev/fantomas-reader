import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../../content/books/le-pendu-de-londres/chapters/19-le-policeman-416.fr.md', import.meta.url), 'utf8')
const expected = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/^##[^\n]*\n+/, '').trim().split(/\s+/u)
const url = '/#books/le-pendu-de-londres/chapters/le-pendu-de-londres-ch019/speed'

test('chapter 19 asset contains the complete source body', async ({ request }) => {
  const response = await request.get('/speed/chapter19.json')
  expect(response.ok()).toBe(true)
  const paragraphs = await response.json() as string[]
  expect(paragraphs.join(' ').split(/\s+/u)).toEqual(expected)
})

test('chapter 19 pages cover the chapter exactly and fit inside the frame', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  const text = page.getByTestId('speed-page')
  await expect(text).toContainText('Hop ! policeman')
  await expect(page.getByRole('button', { name: 'Предыдущая страница' })).toBeDisabled()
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
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
