import { useEffect, useRef, useState } from 'react'
import { partVocabulary } from '../lib/partVocabulary'

const words = Array.from(new Map(partVocabulary.flatMap((part) => part.words.map((word) => {
  const original = word.original.normalize('NFC').trim()
  return [original.toLocaleLowerCase('fr'), original] as const
}))).values()).sort((a, b) => a.localeCompare(b, 'fr'))
const points = words.map((word, index) => {
  const y = 1 - 2 * (index + 0.5) / words.length
  const radius = Math.sqrt(1 - y * y)
  const angle = index * Math.PI * (3 - Math.sqrt(5))
  return { word, x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius }
})
const motionQuery = '(prefers-reduced-motion: reduce)'

export default function WordCloud() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const phase = useRef(0)
  const pointer = useRef({ x: 0, y: 0 })
  const [paused, setPaused] = useState(() => window.matchMedia(motionQuery).matches)
  useEffect(() => {
    document.title = '3D-облако слов — Фантомас'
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
    let frame = 0
    let lastTime: number | null = null
    let width = 0
    let height = 0
    function draw(time: number) {
      const dt = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time
      if (!paused && !document.hidden) phase.current += dt * 0.16
      context!.clearRect(0, 0, width, height)
      const angle = phase.current
      const pitch = 0.25 + Math.sin(angle * 0.7) * 0.18
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const cp = Math.cos(pitch)
      const sp = Math.sin(pitch)
      const radius = Math.min(width * 0.27, height * 0.31)
      const projected = points.map((point) => {
        const x = point.x * cos + point.z * sin
        const z = point.z * cos - point.x * sin
        const y = point.y * cp - z * sp
        const depth = point.y * sp + z * cp
        const perspective = 2.8 / (2.8 - depth)
        return { word: point.word, x, y, depth, perspective }
      }).sort((a, b) => a.depth - b.depth)
      context!.textAlign = 'center'
      context!.textBaseline = 'middle'
      for (const point of projected) {
        const size = Math.max(11, Math.min(30, (width < 500 ? 16 : 21) * point.perspective))
        context!.font = `500 ${size}px system-ui, sans-serif`
        context!.globalAlpha = 0.24 + (point.depth + 1) * 0.38
        context!.fillStyle = point.depth > 0.35 ? '#c7f1ff' : '#78b9ec'
        const textWidth = Math.min(width - 20, context!.measureText(point.word).width)
        const x = Math.max(textWidth / 2 + 10, Math.min(width - textWidth / 2 - 10, width / 2 + point.x * radius * point.perspective))
        context!.fillText(point.word, x, height / 2 + point.y * radius * point.perspective, width - 20)
      }
      context!.globalAlpha = 1
      canvas!.dataset.ready = 'true'
      if (!paused && !document.hidden) frame = window.requestAnimationFrame(draw)
    }
    function restart() {
      window.cancelAnimationFrame(frame)
      lastTime = null
      draw(performance.now())
    }
    function resize() {
      const bounds = canvas!.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = Math.round(width * ratio)
      canvas!.height = Math.round(height * ratio)
      context!.setTransform(ratio, 0, 0, ratio, 0, 0)
      restart()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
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
    <p id="cloud-description">Все французские экзаменационные слова из опубликованных частей: {words.length}. Повторяющиеся формы объединены. Это визуальный режим повторения, оценки и история экзаменов не меняются.</p>
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
      <button type="button" className="nav-btn" aria-pressed={paused} onClick={() => setPaused((value) => !value)}>{paused ? 'Продолжить полёт' : 'Пауза'}</button>
      <span role="status">{paused ? 'Движение остановлено' : 'Облако вращается'}</span>
    </div>
    {words.length > 0 ? <div style={{ overflow: 'hidden', borderRadius: '20px', border: '1px solid #23435c', background: 'radial-gradient(ellipse at center, #142f48 0%, #07111e 70%)' }}>
      <canvas ref={canvasRef} role="img" aria-label="Вращающееся трёхмерное облако французских слов. Полный текстовый список находится ниже." aria-describedby="cloud-description" style={{ display: 'block', width: '100%', height: 'clamp(360px, 65svh, 760px)' }} onPointerMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect()
        pointer.current = { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height }
      }} />
    </div> : <p>Опубликованных экзаменационных слов пока нет.</p>}
    <details style={{ marginTop: '1.5rem' }}>
      <summary>Все слова текстом ({words.length})</summary>
      <ul lang="fr" data-cloud-words style={{ columns: '12rem', overflowWrap: 'anywhere' }}>{words.map((word) => <li key={word}>{word}</li>)}</ul>
    </details>
    <p><a href="#words">Вернуться к словам и экзаменам</a></p>
  </main>
}
