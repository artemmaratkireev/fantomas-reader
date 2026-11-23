import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../../content/books/le-pendu-de-londres/chapters/18-sur-un-air-de-whisky.fr.md', import.meta.url), 'utf8')
const expected = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/^##[^\n]*\n+/, '').trim().split(/\s+/u)
const url = '/#books/le-pendu-de-londres/chapters/le-pendu-de-londres-ch018/speed'

test('chapter 18 asset contains the complete source body', async ({ request }) => {
  const response = await request.get('/speed/chapter18.json')
  expect(response.ok()).toBe(true)
  const paragraphs = await response.json() as string[]
  expect(paragraphs.join(' ').split(/\s+/u)).toEqual(expected)
})

test('all pages cover the chapter exactly and fit inside the frame', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  const text = page.getByTestId('speed-page')
  await expect(text).toContainText('Sur le quai de Victoria Station')
  await expect(page.getByLabel('Размер шрифта')).toHaveValue('16')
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
  await expect(page.getByRole('button', { name: 'Предыдущая страница' })).toBeEnabled()
  await page.getByRole('button', { name: 'Предыдущая страница' }).click()
  await expect(next).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('font size and viewport changes repaginate around the current reading position', async ({ page }) => {
  await page.goto(url)
  const text = page.getByTestId('speed-page')
  await expect(text).toContainText('Sur le quai de Victoria Station')
  await page.getByRole('button', { name: 'Следующая страница' }).click()
  const anchor = Number(await text.getAttribute('data-start'))
  await page.getByLabel('Размер шрифта').selectOption('24')
  await expect(text).toHaveCSS('font-size', '24px')
  await expect.poll(async () => {
    const start = Number(await text.getAttribute('data-start'))
    const end = Number(await text.getAttribute('data-end'))
    return start <= anchor && anchor < end
  }).toBe(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(async () => text.evaluate((el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.reload()
  await expect(text).toContainText('Sur le quai de Victoria Station')
})
