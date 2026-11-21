import { test, expect } from '@playwright/test'
import { advanceFlight, createFlight, FAR, FLIGHT_LIMIT, flightOpacity, NEAR, project } from '../src/lib/wordFlight'

const words = Array.from({ length: 336 }, (_, index) => `mot-${index}`)

test('flight uses a bounded spatially distributed pool, not a sphere', () => {
  const flight = createFlight(words, () => 0.5)
  expect(flight.particles).toHaveLength(FLIGHT_LIMIT)
  const projected = flight.particles.map(project)
  expect(Math.min(...projected.map((point) => point.x))).toBeLessThan(-0.7)
  expect(Math.max(...projected.map((point) => point.x))).toBeGreaterThan(0.7)
  expect(Math.min(...projected.map((point) => point.y))).toBeLessThan(-0.7)
  expect(Math.max(...projected.map((point) => point.y))).toBeGreaterThan(0.7)
})

test('Z decreases, perspective increases, and opacity fades at both ends', () => {
  const flight = createFlight(words, () => 0.5)
  const particle = flight.particles[28]!
  particle.x = 0.1
  particle.y = 0.1
  particle.z = 3
  const before = project(particle)
  advanceFlight(flight, words, 1, () => 0.5)
  expect(particle.z).toBeLessThan(3)
  expect(project(particle).scale).toBeGreaterThan(before.scale)
  expect(project(particle).x).toBeGreaterThan(before.x)
  expect(flightOpacity({ ...particle, z: FAR })).toBe(0)
  expect(flightOpacity({ ...particle, z: NEAR })).toBe(0)
  expect(flightOpacity({ ...particle, z: 2 })).toBe(1)
})

test('recycled particles consume every word in order and return to the far plane', () => {
  const flight = createFlight(words, () => 0.5)
  const seen = flight.particles.map((particle) => particle.word)
  for (let index = 0; index < words.length - FLIGHT_LIMIT; index++) {
    const particle = flight.particles[0]!
    particle.z = NEAR
    advanceFlight(flight, words, 0, () => 0.5)
    seen.push(particle.word)
    expect(particle.z).toBe(FAR)
  }
  expect(seen).toEqual(words)
  expect(flight.particles).toHaveLength(FLIGHT_LIMIT)
  expect(flight.recycled).toBe(words.length - FLIGHT_LIMIT)
})

test('pause preserves the flight and the active pool stays bounded', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#words?view=cloud')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-ready', 'true')
  await expect(canvas).toHaveAttribute('data-active-count', '56')
  const before = await canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL())
  await page.waitForTimeout(150)
  expect(await canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL())).toBe(before)
  await page.getByRole('button', { name: 'Продолжить полёт', exact: true }).click()
  await expect.poll(() => canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL())).not.toBe(before)
  await expect(canvas).toHaveAttribute('data-active-count', '56')
})
