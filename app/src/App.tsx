import { useEffect, useRef, useState } from 'react'
import books from 'virtual:library-toc'
import { publishedChapterIds } from './lib/releasedContent'
import Navigator from './components/Navigator'
import SpeedReader from './components/SpeedReader'

const speedAssets: Readonly<Record<string, string>> = {
  'le-pendu-de-londres-ch018': 'chapter18',
  'le-pendu-de-londres-ch019': 'chapter19',
  'le-pendu-de-londres-ch020': 'chapter20',
  'le-pendu-de-londres-ch021': 'chapter21',
  'le-pendu-de-londres-ch022': 'chapter22',
  'le-pendu-de-londres-ch023': 'chapter23',
  'le-pendu-de-londres-ch024': 'chapter24',
  'le-pendu-de-londres-ch025': 'chapter25',
}

type Route =
  | { kind: 'welcome' }
  | { kind: 'catalog' }
  | { kind: 'book'; bookId: string }
  | { kind: 'speed'; bookId: string; chapterId: string }
  | { kind: 'navigator'; bookId: string; chapterId: string; partNumber: number }

function parseHash(rawHash: string): Route {
  rawHash = rawHash.split('?')[0]
  if (rawHash === '#books') return { kind: 'catalog' }
  if (!rawHash.startsWith('#books/')) return { kind: 'welcome' }
  const parts = rawHash.slice('#books/'.length).split('/')
  const bookId = decodeURIComponent(parts[0] ?? '')
  if (parts.length === 1) return { kind: 'book', bookId }
  if (parts.length >= 3 && parts[1] === 'chapters') {
    const chapterId = decodeURIComponent(parts[2] ?? '')
    if (parts.length === 4 && parts[3] === 'speed') return { kind: 'speed', bookId, chapterId }
    if (parts.length === 3) return { kind: 'navigator', bookId, chapterId, partNumber: 1 }
    if (parts.length === 5 && parts[3] === 'parts') {
      const partNumber = /^\d+$/.test(parts[4]) ? Number(parts[4]) : NaN
      return { kind: 'navigator', bookId, chapterId, partNumber }
    }
  }
  return { kind: 'book', bookId: '__invalid__' }
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash)
  const [expanded, setExpanded] = useState<{ hash: string; chapterId: string } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const route = parseHash(hash)
  const query = new URLSearchParams(hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '')
  const hasFrameTarget = query.has('fragment') || query.has('frame')
  const book = route.kind === 'book' || route.kind === 'navigator' || route.kind === 'speed'
    ? books.find((item) => item.id === route.bookId) : undefined
  const title = route.kind === 'catalog' ? 'Книги'
    : route.kind === 'book' ? book?.title ?? 'Книга не найдена'
      : route.kind === 'navigator' || route.kind === 'speed'
        ? book ? `Глава ${book.chapters.find((c) => c.id === route.chapterId)?.number ?? ''} — ${book.title}` : 'Книга не найдена'
        : 'Фантомас'

  useEffect(() => {
    const sync = () => {
      setHash(window.location.hash)
      setExpanded(null)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = route.kind === 'welcome' ? 'Фантомас' : `${title} — Фантомас`
    if (route.kind === 'catalog' || route.kind === 'book' || route.kind === 'speed') {
      heading.current?.focus()
      window.scrollTo(0, 0)
    } else if (route.kind === 'navigator') window.scrollTo(0, 0)
  }, [hash, title, route.kind])

  if (route.kind === 'welcome') return <main className="welcome"><a className="welcome-title" href="#books">Фантомас</a></main>

  if (route.kind === 'speed') {
    const chapter = book?.chapters.find((item) => item.id === route.chapterId)
    const available = chapter && publishedChapterIds.has(chapter.id)
    const speedAsset = book?.id === 'le-pendu-de-londres' && chapter ? speedAssets[chapter.id] : undefined
    return (
      <main className="catalog" style={{ minHeight: '100dvh', boxSizing: 'border-box', background: '#111', color: '#fff' }}>
        <a className="back" href={book ? `#books/${encodeURIComponent(book.id)}` : '#books'}>К оглавлению</a>
        <h1 ref={heading} tabIndex={-1} style={{ overflowWrap: 'anywhere' }}>{available ? 'Скорочтение' : 'Глава не найдена'}</h1>
        {available ? speedAsset
          ? <SpeedReader key={chapter.id} title={chapter.title} asset={speedAsset} />
          : <div role="region" aria-label={`Скорочтение — ${chapter.title}`} data-testid="speed-reading-frame" style={{ border: '1px solid #fff', background: '#111', width: '100%', minHeight: '60dvh', boxSizing: 'border-box' }} />
          : <p>Эта глава пока недоступна.</p>}
      </main>
    )
  }

  if (route.kind === 'navigator') {
    if (!book) return <main className="catalog"><a className="back" href="#books">К списку книг</a><h1 ref={heading} tabIndex={-1}>Книга не найдена</h1><p>В библиотеке нет книги по этой ссылке.</p></main>
    return <Navigator bookId={book.id} chapterId={route.chapterId} partNumber={route.partNumber}
      initialFragment={hasFrameTarget ? Number(query.get('fragment')) : undefined}
      initialKind={hasFrameTarget ? query.get('frame') ?? '' : undefined}
      onNavigatePart={(nextPart) => { window.location.hash = `#books/${encodeURIComponent(book.id)}/chapters/${encodeURIComponent(route.chapterId)}/parts/${nextPart}` }} />
  }

  const isCatalog = route.kind === 'catalog'
  return (
    <main className="catalog">
      <a className="back" href={!isCatalog ? '#books' : '#welcome'}>{!isCatalog ? 'К списку книг' : 'Назад'}</a>
      <h1 ref={heading} tabIndex={-1} style={{ overflowWrap: 'anywhere' }}>{title}</h1>
      {isCatalog ? books.length === 0 ? <p>В библиотеке пока нет книг.</p> : (
        <ol className="book-list">{books.map((item) => <li key={item.id}><h2><a href={`#books/${encodeURIComponent(item.id)}`}>{item.title}</a></h2><p>{item.authors.join(', ')}</p></li>)}</ol>
      ) : book ? <>
        <p>{book.authors.join(', ')}</p><h2>Оглавление</h2>
        <ol className="book-list" aria-label="Главы" style={{ listStyle: 'none', paddingLeft: 0 }}>
          {book.chapters.map((chapter) => {
            const open = expanded?.hash === hash && expanded.chapterId === chapter.id
            const base = `#books/${encodeURIComponent(book.id)}/chapters/${encodeURIComponent(chapter.id)}`
            return <li key={chapter.id} style={{ overflowWrap: 'anywhere' }}>
              {publishedChapterIds.has(chapter.id) ? <>
                <a href={`${base}/parts/1`} aria-expanded={open} aria-controls={`modes-${chapter.id}`}
                  onClick={(event) => {
                    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                    event.preventDefault()
                    setExpanded(open ? null : { hash, chapterId: chapter.id })
                  }} onKeyDown={(event) => { if (event.key === 'Escape') setExpanded(null) }}>
                  {chapter.title}
                </a>
                {open && <div id={`modes-${chapter.id}`} role="group" aria-label={`Режим чтения — ${chapter.title}`}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setExpanded(null)
                      document.getElementById(`modes-${chapter.id}`)?.previousElementSibling?.scrollIntoView({ block: 'nearest' })
                      ;(event.currentTarget.previousElementSibling as HTMLElement | null)?.focus()
                    }
                  }} style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', padding: '12px 0' }}>
                  <a href={`${base}/parts/1`} style={{ border: '1px solid currentColor', padding: '10px 16px', borderRadius: '6px' }}>Навигатор</a>
                  <a href={`${base}/speed`} style={{ border: '1px solid currentColor', padding: '10px 16px', borderRadius: '6px' }}>Скорочтение</a>
                </div>}
              </> : chapter.title}
            </li>
          })}
        </ol>
      </> : <p>В библиотеке нет книги по этой ссылке.</p>}
    </main>
  )
}
