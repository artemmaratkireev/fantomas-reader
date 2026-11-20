import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useReadingStatistics } from '../lib/useReadingStatistics'
import { partVocabulary } from '../lib/partVocabulary'
import {
  getChapterMeta,
  getPartData,
  lookupGlossaryToken,
  type ChapterMeta,
  type PartData,
} from '../lib/libraryDb'

type DisplayMode = 'all' | 'fr' | 'pair'

const MODE_FRAMES: Record<DisplayMode, number[]> = {
  all: [0, 1, 2],
  fr: [0],
  pair: [0, 2],
}

const TOKEN_SPLIT_RE = /([\p{L}\p{M}\p{N}]+(?:[’'-][\p{L}\p{M}\p{N}]+)*)/gu

interface NavigatorProps {
  bookId: string
  chapterId: string
  partNumber: number
  initialFragment?: number
  initialKind?: string
  onNavigatePart: (part: number) => void
}

interface HintState {
  word: string
  pronunciation: string
  meaning: string
}

export default function Navigator({
  bookId,
  chapterId,
  partNumber,
  initialFragment,
  initialKind,
  onNavigatePart,
}: NavigatorProps) {
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [meta, setMeta] = useState<ChapterMeta | null>(null)
  const [partData, setPartData] = useState<PartData | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const requestKey = `${bookId}:${chapterId}:${partNumber}:${initialFragment ?? ''}:${initialKind ?? ''}:${reloadTick}`
  const loading = loadedKey !== requestKey

  const [fragmentIndex, setFragmentIndex] = useState(0)
  const [frameIndex, setFrameIndex] = useState(0)
  const [mode, setMode] = useState<DisplayMode>('all')
  const [speedMs, setSpeedMs] = useState<number>(5000)
  const [isPaused, setIsPaused] = useState(false)
  const [isDocHidden, setIsDocHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false,
  )
  const [hint, setHint] = useState<HintState | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const tocHref = `#books/${encodeURIComponent(bookId)}`
  const hasVocabulary = partVocabulary.some((set) =>
    set.bookId === bookId && set.chapterId === chapterId && set.partNumber === partNumber)
  const wordsHref = `#words?book=${encodeURIComponent(bookId)}&chapter=${encodeURIComponent(chapterId)}&part=${partNumber}`

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const chapterMeta = await getChapterMeta(bookId, chapterId)
        if (cancelled) return
        if (!chapterMeta) {
          setError(null)
          setMeta(null)
          setPartData(null)
          setLoadedKey(requestKey)
          return
        }
        setMeta(chapterMeta)

        if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > chapterMeta.partCount) {
          setError(null)
          setPartData(null)
          setLoadedKey(requestKey)
          return
        }

        const data = await getPartData(chapterId, partNumber)
        if (cancelled) return
        const targetFrame = ['fr', 'pron', 'ru'].indexOf(initialKind ?? '')
        if (initialFragment !== undefined && (
          !Number.isInteger(initialFragment) || initialFragment < 1 ||
          initialFragment > (data?.fragments.length ?? 0) || targetFrame < 0
        )) {
          throw new Error('Кадр по этой ссылке не найден. Вернитесь в статистику или выберите часть в оглавлении.')
        }
        setError(null)
        setPartData(data)
        setFragmentIndex(initialFragment === undefined ? 0 : initialFragment - 1)
        setFrameIndex(initialFragment === undefined ? 0 : targetFrame)
        if (initialFragment !== undefined) setMode('all')
        setHint(null)
        setLoadedKey(requestKey)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Ошибка загрузки данных')
        setLoadedKey(requestKey)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [bookId, chapterId, partNumber, initialFragment, initialKind, requestKey])

  useEffect(() => {
    if (!loading) {
      headingRef.current?.focus()
    }
  }, [loading, chapterId, partNumber, error])

  useEffect(() => {
    const onVisibility = () => {
      setIsDocHidden(document.visibilityState === 'hidden')
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (hint && !dialog.open) {
      dialog.showModal()
    } else if (!hint && dialog.open) {
      dialog.close()
    }
  }, [hint])

  const frames = MODE_FRAMES[mode]
  const fragments = partData?.fragments ?? []
  const currentFragment = fragments[fragmentIndex] ?? null
  const activeFrameType = frames[frameIndex] ?? 0

  useEffect(() => {
    if (textRef.current) textRef.current.scrollTop = 0
  }, [requestKey, loading, fragmentIndex, activeFrameType])

  useReadingStatistics({
    bookId, chapterId, partNumber, fragmentIndex,
    kind: activeFrameType,
    text: !currentFragment ? '' : activeFrameType === 0
      ? currentFragment.original : activeFrameType === 1
        ? currentFragment.pronunciation : currentFragment.translation,
    ready: !loading && !error && !!meta && !!currentFragment,
    hintOpen: hint !== null,
  })

  const stepNext = useCallback(() => {
    if (fragments.length === 0) return
    if (frameIndex + 1 < frames.length) {
      setFrameIndex(frameIndex + 1)
    } else if (fragmentIndex + 1 < fragments.length) {
      setFragmentIndex(fragmentIndex + 1)
      setFrameIndex(0)
    } else {
      setIsPaused(true)
    }
  }, [fragments.length, frameIndex, frames.length, fragmentIndex])

  const stepPrev = useCallback(() => {
    if (fragments.length === 0) return
    if (frameIndex > 0) {
      setFrameIndex(frameIndex - 1)
    } else if (fragmentIndex > 0) {
      setFragmentIndex(fragmentIndex - 1)
      setFrameIndex(frames.length - 1)
    }
  }, [fragments.length, frameIndex, frames.length, fragmentIndex])

  const resetToFirst = useCallback(() => {
    setFragmentIndex(0)
    setFrameIndex(0)
  }, [])

  const hintOpen = hint !== null

  useEffect(() => {
    if (loading || error || !currentFragment || isPaused || hintOpen || isDocHidden) {
      return
    }
    const isAtEnd =
      fragmentIndex === fragments.length - 1 && frameIndex === frames.length - 1
    if (isAtEnd) {
      return
    }
    const timer = window.setTimeout(() => {
      stepNext()
    }, speedMs)
    return () => window.clearTimeout(timer)
  }, [
    loading,
    error,
    currentFragment,
    isPaused,
    hintOpen,
    isDocHidden,
    fragmentIndex,
    frameIndex,
    fragments.length,
    frames.length,
    speedMs,
    stepNext,
  ])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && hintOpen) {
        event.preventDefault()
        setHint(null)
        return
      }
      if (hintOpen) return

      const target = event.target
      const isSelectOrInput =
        target instanceof HTMLElement &&
        ['SELECT', 'INPUT', 'TEXTAREA'].includes(target.tagName)
      if (isSelectOrInput) return

      if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepNext()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepPrev()
      } else if (event.key === ' ') {
        const isInteractive =
          target instanceof HTMLElement &&
          ['BUTTON', 'A', 'SUMMARY'].includes(target.tagName)
        if (isInteractive) return
        event.preventDefault()
        setIsPaused((prev) => !prev)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hintOpen, stepNext, stepPrev])

  const handleWordClick = useCallback(
    async (word: string) => {
      try {
        const entry = await lookupGlossaryToken(chapterId, word, partNumber)
        setHint({
          word,
          pronunciation: entry?.pronunciation ?? '—',
          meaning: entry?.meaning ?? 'Нет подсказки в словаре.',
        })
      } catch {
        setHint({
          word,
          pronunciation: '—',
          meaning: 'Ошибка чтения словаря.',
        })
      }
    },
    [chapterId, partNumber],
  )

  const renderedFrench = useMemo(() => {
    if (!currentFragment) return null
    const text = currentFragment.original
    const nodes: ReactNode[] = []
    let lastIndex = 0
    for (const match of text.matchAll(TOKEN_SPLIT_RE)) {
      const matchIndex = match.index ?? 0
      if (matchIndex > lastIndex) {
        nodes.push(text.slice(lastIndex, matchIndex))
      }
      const token = match[1]
      const key = `${matchIndex}-${token}`
      nodes.push(
        <button
          key={key}
          type="button"
          className="word"
          onClick={() => void handleWordClick(token)}
        >
          {token}
        </button>,
      )
      lastIndex = matchIndex + token.length
    }
    if (lastIndex < text.length) {
      nodes.push(text.slice(lastIndex))
    }
    return nodes
  }, [currentFragment, handleWordClick])

  if (loading) {
    return (
      <main className="navigator-shell">
        <a className="back" href={tocHref}>К оглавлению</a>
        <h1 ref={headingRef} tabIndex={-1}>Загрузка главы…</h1>
      </main>
    )
  }

  if (error) {
    return (
      <main className="navigator-shell">
        <a className="back" href={tocHref}>К оглавлению</a>
        <h1 ref={headingRef} tabIndex={-1}>Ошибка загрузки</h1>
        <p className="navigator-error">{error}</p>
        <button
          type="button"
          className="nav-btn"
          onClick={() => setReloadTick((t) => t + 1)}
        >
          Повторить
        </button>
      </main>
    )
  }

  if (!meta) {
    return (
      <main className="navigator-shell">
        <a className="back" href={tocHref}>К оглавлению</a>
        <h1 ref={headingRef} tabIndex={-1}>Глава не найдена</h1>
        <p>Эта глава ещё не добавлена в базу чтения.</p>
      </main>
    )
  }

  if (!partData || fragments.length === 0) {
    return (
      <main className="navigator-shell">
        <a className="back" href={tocHref}>К оглавлению</a>
        <h1 ref={headingRef} tabIndex={-1}>Часть не найдена</h1>
        <p>Выберите часть от 1 до {meta.partCount}.</p>
      </main>
    )
  }

  const isAtStart = fragmentIndex === 0 && frameIndex === 0
  const isAtEnd = fragmentIndex === fragments.length - 1 && frameIndex === frames.length - 1

  const frameClass =
    activeFrameType === 0
      ? 'nav-text-fr'
      : activeFrameType === 1
        ? 'nav-text-pron'
        : 'nav-text-ru'
  const frameLang = activeFrameType === 0 ? 'fr' : 'ru'

  return (
    <main className="navigator-shell">
      <header className="navigator-header">
        <div className="navigator-top-row">
          <a className="back" href={tocHref}>К оглавлению</a>
          <span className="navigator-chapter-title">{meta.titleFr}</span>
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="navigator-part-heading">
          Часть {partNumber} из {meta.partCount}
        </h1>
        <nav className="part-nav" aria-label="Навигация по частям">
          <button
            type="button"
            className="nav-btn"
            disabled={partNumber <= 1}
            onClick={() => onNavigatePart(partNumber - 1)}
          >
            Предыдущая часть
          </button>
          <select
            aria-label="Выбор части"
            className="nav-select"
            value={partNumber}
            onChange={(e) => onNavigatePart(Number(e.target.value))}
          >
            {Array.from({ length: meta.partCount }, (_, i) => i + 1).map((num) => (
              <option key={num} value={num}>
                Часть {num} из {meta.partCount}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="nav-btn"
            disabled={partNumber >= meta.partCount}
            onClick={() => onNavigatePart(partNumber + 1)}
          >
            Следующая часть
          </button>
        </nav>
      </header>

      <section className="navigator-stage" aria-live="polite">
        <div id="count" className="navigator-count">
          Фрагмент {fragmentIndex + 1} из {fragments.length} · кадр {frameIndex + 1} из {frames.length}
        </div>

        <div
          id="text"
          ref={textRef}
          className={`navigator-text ${frameClass}`}
          lang={frameLang}
          tabIndex={0}
          role="region"
          aria-label="Текст текущего кадра"
        >
          {currentFragment?.sceneBreakBefore && (
            <div className="scene-break" aria-label="Разделитель сцены">***</div>
          )}
          {activeFrameType === 0
            ? renderedFrench
            : activeFrameType === 1
              ? currentFragment?.pronunciation
              : currentFragment?.translation}
        </div>
      </section>

      <section className="navigator-controls" aria-label="Управление навигатором">
        <button
          id="prev"
          type="button"
          className="nav-btn"
          disabled={isAtStart}
          onClick={stepPrev}
        >
          Назад
        </button>
        <button
          id="next"
          type="button"
          className="nav-btn"
          disabled={isAtEnd}
          onClick={stepNext}
        >
          Вперёд
        </button>
        <button
          id="pause"
          type="button"
          className="nav-btn"
          onClick={() => setIsPaused((prev) => !prev)}
        >
          {isPaused ? 'Продолжить' : 'Пауза'}
        </button>
        <button
          id="first"
          type="button"
          className="nav-btn"
          onClick={resetToFirst}
        >
          Сначала
        </button>
        <select
          id="mode"
          aria-label="Режим отображения"
          className="nav-select"
          value={mode}
          onChange={(e) => {
            setMode(e.target.value as DisplayMode)
            setFrameIndex(0)
          }}
        >
          <option value="all">Все (3)</option>
          <option value="fr">Только оригинал</option>
          <option value="pair">Оригинал и перевод</option>
        </select>
        <select
          id="speed"
          aria-label="Скорость переключения"
          className="nav-select"
          value={speedMs}
          onChange={(e) => setSpeedMs(Number(e.target.value))}
        >
          <option value={3000}>3 с</option>
          <option value={5000}>5 с</option>
          <option value={8000}>8 с</option>
        </select>
      </section>

      {isAtEnd && hasVocabulary && (
        <p className="part-vocabulary-link" role="status">
          Часть завершена. <a href={wordsHref}>Слова этой части</a>
        </p>
      )}

      <section className="navigator-notes">
        <div id="note" className="navigator-note">
          {currentFragment?.explanation}
        </div>

        <details className="connection-details">
          <summary>Связь с предыдущим отрывком</summary>
          <ul className="connection-list">
            {partData.connectionNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </details>
      </section>

      <footer className="navigator-instructions">
        <p>
          Нажмите на французское слово для подсказки. Стрелки — переход; пробел — пауза; Escape — закрыть подсказку.
        </p>
        <p>
          Произношение приблизительное; ◌̃ обозначает носовой гласный, ◌́ — ударение. В подсказке выделен последний полный слог отдельного слова, в строке произношения — конец ритмической группы.
        </p>
      </footer>

      <dialog
        id="hint"
        ref={dialogRef}
        className="hint-dialog"
        onCancel={(e) => {
          e.preventDefault()
          setHint(null)
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setHint(null)
          }
        }}
      >
        {hint && (
          <div className="hint-content">
            <div id="hw" className="hint-word" lang="fr">{hint.word}</div>
            <div id="hp" className="hint-pron" lang="ru">{hint.pronunciation}</div>
            <div id="hm" className="hint-meaning" lang="ru">{hint.meaning}</div>
            <button
              id="close"
              type="button"
              className="nav-btn hint-close"
              onClick={() => setHint(null)}
            >
              Закрыть
            </button>
          </div>
        )}
      </dialog>
    </main>
  )
}
