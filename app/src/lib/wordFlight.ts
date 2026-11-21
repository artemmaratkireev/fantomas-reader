export const FLIGHT_LIMIT = 56
export const FAR = 4.8
export const NEAR = 0.8
const FOCAL = 1.6
const SPEED = 0.28
export type Particle = { word: string; x: number; y: number; z: number }
export type Flight = { particles: Particle[]; next: number; recycled: number }
export function project(particle: Particle) {
  const scale = FOCAL / particle.z
  return { x: particle.x * scale, y: particle.y * scale, scale }
}
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}
export function flightOpacity(particle: Particle) {
  const point = project(particle)
  return smooth((FAR - particle.z) / 0.65) * smooth((particle.z - NEAR) / 0.6) * smooth((1.15 - Math.max(Math.abs(point.x), Math.abs(point.y))) / 0.28)
}
export function createFlight(words: readonly string[], random = Math.random): Flight {
  const count = Math.min(FLIGHT_LIMIT, words.length)
  const columns = 8
  const rows = Math.ceil(count / columns)
  const particles = Array.from({ length: count }, (_, index) => {
    const z = NEAR + (FAR - NEAR) * (index + 0.5) / count
    const x = ((index % columns + 0.2 + random() * 0.6) / columns * 2 - 1) * 0.94
    const y = ((Math.floor(index / columns) + 0.2 + random() * 0.6) / rows * 2 - 1) * 0.94
    return { word: words[index]!, x: x * z / FOCAL, y: y * z / FOCAL, z }
  })
  return { particles, next: count % Math.max(1, words.length), recycled: 0 }
}
export function advanceFlight(flight: Flight, words: readonly string[], seconds: number, random = Math.random) {
  if (!words.length) return
  for (const particle of flight.particles) {
    particle.z -= Math.max(0, seconds) * SPEED
    const point = project(particle)
    if (particle.z > NEAR && Math.abs(point.x) < 1.15 && Math.abs(point.y) < 1.15) continue
    particle.word = words[flight.next]!
    flight.next = (flight.next + 1) % words.length
    flight.recycled++
    particle.z = FAR
    let best = { x: 0, y: 0, distance: -1 }
    for (let attempt = 0; attempt < 24; attempt++) {
      const x = (random() * 2 - 1) * 0.94
      const y = (random() * 2 - 1) * 0.94
      let distance = Infinity
      for (const other of flight.particles) {
        if (other === particle) continue
        const location = project(other)
        distance = Math.min(distance, (x - location.x) ** 2 + (y - location.y) ** 2)
      }
      if (distance > best.distance) best = { x, y, distance }
    }
    particle.x = best.x * FAR / FOCAL
    particle.y = best.y * FAR / FOCAL
  }
}
