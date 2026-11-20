import { expect, test } from '@playwright/test'

test('Words uses navigator green for translations and preserves pronunciation and French colors', async ({ page }) => {
  await page.goto('/#words')
  await expect(page.locator('#words-heading')).toBeVisible()
  const translations = page.locator('#words-heading ~ section li > div[lang="ru"]:last-child')
  const pronunciations = page.locator('#words-heading ~ section li > div[lang="ru"]:not(:last-child)')
  const originals = page.locator('#words-heading ~ section li > div[lang="fr"]')
  await expect(translations.first()).toBeVisible()
  expect(await translations.count()).toBeGreaterThan(0)
  expect(await pronunciations.count()).toBe(await translations.count())
  expect(await originals.count()).toBe(await translations.count())
  expect(await translations.evaluateAll((nodes) => [...new Set(nodes.map((node) => getComputedStyle(node).color))])).toEqual(['rgb(168, 232, 186)'])
  expect(await pronunciations.evaluateAll((nodes) => [...new Set(nodes.map((node) => getComputedStyle(node).color))])).toEqual(['rgb(139, 213, 255)'])
  expect(await originals.evaluateAll((nodes) => [...new Set(nodes.map((node) => getComputedStyle(node).color))])).toEqual(['rgb(255, 255, 255)'])
})
