import { useEffect, useRef, useState } from 'react'
import { partVocabulary } from '../lib/partVocabulary'
import { advanceFlight, createFlight, flightOpacity, project, type Flight } from '../lib/wordFlight'

const words = Array.from(new Map(partVocabulary.flatMap((part) => part.words.map((word) => {
  const original = word.original.normalize('NFC').trim()
  return [original.toLocaleLowerCase('fr'), original] as const
}))).values()).sort((a, b) => a.localeCompare(b, 'fr'))
const motionQuery = '(prefers-reduced-motion: reduce)'

export default function WordCloud() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const flightRef = useRef<Flight | null>(null)
  const [paused, setPaused] = useState(() => window.matchMedia(motionQuery).matches)
  useEffect(() => {
    document.title = 'Полёт сквозь слова — Фантомас'
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
    const preference = window.matchMedia(motionQuery)
    const change = () => { if (preference.matches) setPaused(true) }
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const ctx = context
    const surface = canvas
    const flight = flightRef.current ?? createFlight(words)
    flightRef.current = flight
    let frame = 0
    let lastTime: number | null = null
    let width = 0
    let height = 0
    function draw(time: number) {
      const dt = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time
      if (!paused && !document.hidden) advanceFlight(flight, words, dt)
      ctx.clearRect(0, 0, width, height)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const boxes: { left: number; right: number; top: number; bottom: number }[] = []
      let visible = 0
      // Foreground labels get priority; overlapping background labels are omitted.
      const ordered = [...flight.particles].sort((a, b) => a.z - b.z)
      for (const particle of ordered) {
        const point = project(particle)
        const opacity = flightOpacity(particle)
        if (opacity < 0.015) continue
        const size = (width < 500 ? 22 : 27) * point.scale
        const x = width / 2 + point.x * width / 2
        const y = height / 2 + point.y * height / 2
        ctx.font = `500 ${size}px system-ui, sans-serif`
        const half = ctx.measureText(particle.word).width / 2
        const box = { left: x - half - 5, right: x + half + 5, top: y - size * 0.6 - 4, bottom: y + size * 0.6 + 4 }
        if (boxes.some((other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)) continue
        boxes.push(box)
        ctx.globalAlpha = opacity
        ctx.fillStyle = point.scale > 1 ? '#e5f7ff' : '#8dcaf0'
        ctx.fillText(particle.word, x, y)
        visible++
      }
      ctx.globalAlpha = 1
      surface.dataset.ready = 'true'
      surface.dataset.activeCount = String(flight.particles.length)
      surface.dataset.visibleCount = String(visible)
      surface.dataset.recycled = String(flight.recycled)
      if (!paused && !document.hidden) frame = window.requestAnimationFrame(draw)
    }
    function restart() {
      window.cancelAnimationFrame(frame)
      lastTime = null
      draw(performance.now())
    }
    function resize() {
      const bounds = surface.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      surface.width = Math.round(width * ratio)
      surface.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      restart()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(surface)
    document.addEventListener('visibilitychange', restart)
    resize()
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', restart)
    }
  }, [paused])
  return <main className="catalog" style={{ maxWidth: '1100px' }}>
    <a className="back" href="#words">К словам</a>
    <h1 ref={headingRef} tabIndex={-1}>3D-облако слов</h1>
    <p id="cloud-description">Полёт сквозь французские экзаменационные слова. В потоке до 56 слов; весь список ({words.length}) проходит по очереди. Повторяющиеся формы объединены. Оценки и история экзаменов не меняются.</p>
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
      <button type="button" className="nav-btn" aria-pressed={paused} onClick={() => setPaused((value) => !value)}>{paused ? 'Продолжить полёт' : 'Пауза'}</button>
      <span role="status">{paused ? 'Движение остановлено' : 'Полёт сквозь слова'}</span>
    </div>
    {words.length > 0 ? <div style={{ overflow: 'hidden', borderRadius: '20px', border: '1px solid #23435c', background: 'radial-gradient(ellipse at center, #10253a 0%, #050c17 75%)' }}>
      <canvas ref={canvasRef} role="img" aria-label="Полёт сквозь французские слова: из глубины экрана на зрителя. Полный текстовый список находится ниже." aria-describedby="cloud-description" style={{ display: 'block', width: '100%', height: 'clamp(360px, 65svh, 760px)' }} />
    </div> : <p>Опубликованных экзаменационных слов пока нет.</p>}
    <details style={{ marginTop: '1.5rem' }}>
      <summary>Все слова текстом ({words.length})</summary>
      <ul lang="fr" data-cloud-words style={{ columns: '12rem', overflowWrap: 'anywhere' }}>{words.map((word) => <li key={word}>{word}</li>)}</ul>
    </details>
    <p><a href="#words">Вернуться к словам и экзаменам</a></p>
  </main>
}
