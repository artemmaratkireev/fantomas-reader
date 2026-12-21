import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

type Paragraph = { words: string[]; start: number; end: number; scene: boolean }
type PageRange = { start: number; end: number }
type ReadingMode = 'word' | 'line' | 'half'
type TextLine = { top: number; bottom: number }

function slices(paragraphs: Paragraph[], range: PageRange) {
  return paragraphs.filter((p) => p.end > range.start && p.start < range.end).map((p) => {
    const start = Math.max(range.start, p.start)
    const words = p.words.slice(start - p.start, Math.min(p.words.length, range.end - p.start))
    return { key: p.start, start, words, text: words.join(' '), continuation: range.start > p.start, scene: p.scene }
  })
}

export default function SpeedReader({ title, asset, lang = 'fr', label = 'Скорочтение' }: { title: string; asset: string; lang?: string; label?: string }) {
  const [text, setText] = useState<string[] | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [fontSize, setFontSize] = useState(16)
  const [pages, setPages] = useState<PageRange[]>([])
  const [page, setPage] = useState(0)
  const [running, setRunning] = useState(false)
  const [mode, setMode] = useState<ReadingMode>('word')
  const [activeWord, setActiveWord] = useState<number | null>(null)
  const [activeLine, setActiveLine] = useState<number | null>(null)
  const [lines, setLines] = useState<TextLine[]>([])
  const frame = useRef<HTMLDivElement>(null)
  const visiblePage = useRef<HTMLDivElement>(null)
  const measure = useRef<HTMLDivElement>(null)
  const anchor = useRef(0)
  const [layoutError, setLayoutError] = useState('')

  const resetPlayback = () => {
    setRunning(false)
    setActiveWord(null)
    setActiveLine(null)
  }

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    fetch(`${import.meta.env.BASE_URL}speed/${asset}.json`, { signal: controller.signal, cache: 'no-cache' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Не удалось загрузить главу.')
        const data: unknown = await response.json()
        if (!Array.isArray(data) || data.length === 0 || !data.every((p) => typeof p === 'string' && p.trim())) throw new Error('Неверный формат главы.')
        setText(data as string[])
      }).catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Не удалось загрузить главу.')
      })
    return () => controller.abort()
  }, [retry, asset])

  const paragraphs = useMemo(() => {
    let offset = 0
    return (text ?? []).map((value): Paragraph => {
      const words = value.trim().split(/\s+/u)
      const start = offset
      offset += words.length
      return { words, start, end: offset, scene: value.trim() === '***' }
    })
  }, [text])

  useLayoutEffect(() => {
    const element = measure.current
    const box = frame.current
    if (!element || !box || !paragraphs.length) return
    let disposed = false
    let animation = 0
    const total = paragraphs[paragraphs.length - 1].end
    const render = (range: PageRange) => {
      const nodes = slices(paragraphs, range).map((piece) => {
        const p = document.createElement('p')
        p.className = piece.scene ? 'speed-scene' : piece.continuation ? 'speed-continuation' : ''
        piece.words.forEach((word, index) => {
          if (index) p.append(document.createTextNode(' '))
          const span = document.createElement('span')
          span.className = 'speed-word'
          span.textContent = word
          p.append(span)
        })
        return p
      })
      element.replaceChildren(...nodes)
    }
    const paginate = () => {
      if (disposed || element.clientWidth === 0 || element.clientHeight === 0) return
      setRunning(false)
      setActiveWord(null)
      setActiveLine(null)
      const next: PageRange[] = []
      let start = 0
      while (start < total) {
        let low = start + 1
        let high = total
        let best = start
        while (low <= high) {
          const end = Math.floor((low + high) / 2)
          render({ start, end })
          if (element.scrollHeight <= element.clientHeight && element.scrollWidth <= element.clientWidth) {
            best = end
            low = end + 1
          } else high = end - 1
        }
        if (best === start) {
          setLayoutError('Рамка слишком мала. Уменьшите шрифт или увеличьте окно.')
          setPages([])
          element.replaceChildren()
          return
        }
        next.push({ start, end: best })
        start = best
      }
      element.replaceChildren()
      const position = Math.max(0, next.findIndex((range) => range.start <= anchor.current && anchor.current < range.end))
      setLayoutError('')
      setPages(next)
      setPage(position)
    }
    const schedule = () => {
      cancelAnimationFrame(animation)
      animation = requestAnimationFrame(paginate)
    }
    paginate()
    const observer = new ResizeObserver(schedule)
    observer.observe(box)
    document.fonts.addEventListener('loadingdone', schedule)
    void document.fonts.ready.then(() => { if (!disposed) schedule() })
    return () => {
      disposed = true
      cancelAnimationFrame(animation)
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', schedule)
    }
  }, [paragraphs, fontSize])

  const current = pages[page]
  const content = useMemo(() => current ? slices(paragraphs, current) : [], [paragraphs, current])
  const readableWords = useMemo(() => content.flatMap((piece) => piece.scene ? [] : piece.words.flatMap((word, index) => /[\p{L}\p{N}]/u.test(word) ? [piece.start + index] : [])), [content])

  useLayoutEffect(() => {
    const element = visiblePage.current
    if (!element) return
    const origin = element.getBoundingClientRect().top
    const rects: DOMRect[] = []
    element.querySelectorAll('p:not(.speed-scene)').forEach((p) => {
      const range = document.createRange()
      range.selectNodeContents(p)
      rects.push(...Array.from(range.getClientRects()).filter((rect) => rect.width > 0 && rect.height > 0))
    })
    rects.sort((a, b) => a.top - b.top || a.left - b.left)
    const rows: TextLine[] = []
    for (const rect of rects) {
      const top = rect.top - origin
      const bottom = rect.bottom - origin
      const previous = rows[rows.length - 1]
      if (previous && Math.abs(previous.top - top) < 1) previous.bottom = Math.max(previous.bottom, bottom)
      else rows.push({ top, bottom })
    }
    setLines(rows.map((row) => ({ top: Math.max(0, row.top - 0.5), bottom: Math.min(element.clientHeight, row.bottom + 0.5) })))
    setRunning(false)
    setActiveWord(null)
    setActiveLine(null)
  }, [content, fontSize])

  const blocks = useMemo(() => {
    if (mode !== 'half') return lines
    const middle = Math.ceil(lines.length / 2)
    return [lines.slice(0, middle), lines.slice(middle)]
      .filter((part) => part.length > 0)
      .map((part) => ({ top: part[0].top, bottom: part[part.length - 1].bottom }))
  }, [lines, mode])

  useEffect(() => {
    if (!running) return
    if (mode === 'word' && activeWord === null) return
    if (mode !== 'word' && activeLine === null) return
    const timer = window.setTimeout(() => {
      if (mode !== 'word') {
        const next = (activeLine ?? -1) + 1
        if (next >= blocks.length) setRunning(false)
        else setActiveLine(next)
      } else {
        const next = readableWords[readableWords.indexOf(activeWord!) + 1]
        if (next === undefined) setRunning(false)
        else setActiveWord(next)
      }
    }, mode === 'half' ? 5000 : mode === 'line' ? 1000 : 500)
    return () => window.clearTimeout(timer)
  }, [running, mode, activeWord, activeLine, readableWords, blocks])

  const togglePlayback = () => {
    if (running) { setRunning(false); return }
    if (mode !== 'word') {
      if (!blocks.length) return
      if (activeLine === null || activeLine === blocks.length - 1) setActiveLine(0)
    } else {
      if (!readableWords.length) return
      if (activeWord === null || activeWord === readableWords[readableWords.length - 1]) setActiveWord(readableWords[0])
    }
    setRunning(true)
  }
  const navigate = (target: number) => {
    if (!pages[target]) return
    resetPlayback()
    anchor.current = pages[target].start
    setPage(target)
  }
  const renderContent = (overlay = false) => content.map((piece) => <p key={piece.key} className={piece.scene ? 'speed-scene' : piece.continuation ? 'speed-continuation' : ''}>{piece.words.map((word, index) => <Fragment key={piece.start + index}>{index > 0 ? ' ' : ''}<span className={`speed-word${!overlay && mode === 'word' && activeWord === piece.start + index ? ' speed-word-active' : ''}`} data-word-index={piece.start + index}>{word}</span></Fragment>)}</p>)
  const highlightedLine = mode !== 'word' && activeLine !== null ? blocks[activeLine] : undefined
  return <section className="speed-reader" aria-label={`Чтение — ${title}`}>
    <style>{`
      .speed-reader { min-width:0; color:#fff; }
      .speed-reader .speed-frame { border:1px solid #fff; background:#111; height:60dvh; width:100%; box-sizing:border-box; padding:clamp(16px,3vw,32px) clamp(16px,4vw,40px); }
      .speed-reader .speed-inside { position:relative; width:100%; height:100%; }
      .speed-reader .speed-page { position:absolute; inset:0; overflow:hidden; font-family:Georgia,'Times New Roman',serif; font-size:inherit; line-height:1.55; text-align:justify; overflow-wrap:anywhere; }
      .speed-reader .speed-page p { margin:0 0 .65em; padding:0; text-indent:1.4em; line-height:inherit; font:inherit; text-align:inherit; }
      .speed-reader .speed-page p:last-child { margin-bottom:0; }
      .speed-reader .speed-page .speed-continuation { text-indent:0; }
      .speed-reader .speed-page .speed-scene { text-align:center; text-indent:0; }
      .speed-reader .speed-page .speed-word { color:#fff; font:inherit; }
      .speed-reader .speed-page .speed-word-active,
      .speed-reader .speed-line-overlay .speed-word { color:#a8e8ba; text-shadow:none; }
      .speed-reader .speed-line-overlay { pointer-events:none; user-select:none; }
      .speed-reader .speed-controls { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:16px; margin:16px 0; }
      .speed-reader .speed-playback-controls { flex-direction:column; gap:8px; }
      .speed-reader button { min-width:44px; min-height:44px; }
      .speed-reader button:disabled { opacity:.4; }
      .speed-reader select { font-size:16px; }
    `}</style>
    <div className="speed-controls speed-playback-controls">
      <button type="button" aria-pressed={running} disabled={(mode !== 'word' ? !blocks.length : !readableWords.length) || !!error || !!layoutError} onClick={togglePlayback}>{running ? 'Пауза' : 'Пуск'}</button>
      <label>Режим скорочтения <select aria-label="Режим скорочтения" value={mode} onChange={(event) => {
        resetPlayback()
        setMode(event.target.value as ReadingMode)
      }}><option value="word">по слову</option><option value="line">построчный</option><option value="half">пол страницы</option></select></label>
      <label>Размер шрифта <select aria-label="Размер шрифта" value={fontSize} onChange={(event) => {
        resetPlayback()
        if (current) anchor.current = current.start
        setFontSize(Number(event.target.value))
      }}>{[12, 14, 16, 18, 20, 22, 24, 28, 32].map((size) => <option key={size} value={size}>{size} px</option>)}</select></label>
    </div>
    {error && <p role="alert">{error} <button onClick={() => setRetry((value) => value + 1)}>Повторить загрузку</button></p>}
    {layoutError && <p role="alert">{layoutError}</p>}
    <div ref={frame} className="speed-frame" role="region" aria-label={`${label} — ${title}`} data-testid="speed-reading-frame" style={{ fontSize }}>
      <div className="speed-inside" lang={lang}>
        <div ref={visiblePage} className="speed-page" data-testid="speed-page" data-start={current?.start} data-end={current?.end} data-line-count={lines.length}>
          {renderContent()}
        </div>
        {highlightedLine && <div className="speed-page speed-line-overlay" data-testid={mode === 'half' ? 'speed-half-highlight' : 'speed-line-highlight'} data-active-line={activeLine} data-line-top={highlightedLine.top} data-line-bottom={highlightedLine.bottom} aria-hidden="true" style={{ clipPath: `inset(${highlightedLine.top}px 0 calc(100% - ${highlightedLine.bottom}px) 0)` }}>{renderContent(true)}</div>}
        <div ref={measure} className="speed-page" aria-hidden="true" style={{ visibility: 'hidden', pointerEvents: 'none' }} />
      </div>
    </div>
    <nav className="speed-controls" aria-label="Страницы скорочтения">
      <button type="button" aria-label="Предыдущая страница" disabled={!current || page === 0} onClick={() => navigate(page - 1)}>←</button>
      <span role="status" aria-live="polite">{current ? `Страница ${page + 1} из ${pages.length}` : error || layoutError ? 'Страницы недоступны' : 'Подготовка страниц…'}</span>
      <button type="button" aria-label="Следующая страница" disabled={!current || page === pages.length - 1} onClick={() => navigate(page + 1)}>→</button>
    </nav>
  </section>
}
