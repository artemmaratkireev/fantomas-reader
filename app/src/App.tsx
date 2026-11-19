import { useEffect, useRef, useState } from 'react'
import books from 'virtual:library-toc'
import Navigator from './components/Navigator'

const PUBLISHED_CHAPTER_IDS = new Set(['le-pendu-de-londres-ch015', 'le-pendu-de-londres-ch016', 'le-pendu-de-londres-ch017'])

type Route =
  | { kind: 'welcome' }
  | { kind: 'catalog' }
  | { kind: 'book'; bookId: string }
  | { kind: 'navigator'; bookId: string; chapterId: string; partNumber: number }

function parseHash(rawHash: string): Route {
  rawHash = rawHash.split('?')[0]
  if (rawHash === '#books') return { kind: 'catalog' }
  if (!rawHash.startsWith('#books/')) return { kind: 'welcome' }

  const rest = rawHash.slice('#books/'.length)
  const parts = rest.split('/')
  const bookId = decodeURIComponent(parts[0] ?? '')

  if (parts.length === 1) {
    return { kind: 'book', bookId }
  }

  if (parts.length >= 3 && parts[1] === 'chapters') {
    const chapterId = decodeURIComponent(parts[2] ?? '')
    if (parts.length === 3) {
      return { kind: 'navigator', bookId, chapterId, partNumber: 1 }
    }
    if (parts.length === 5 && parts[3] === 'parts') {
      const parsedPart = Number(parts[4])
      const partNumber = /^\d+$/.test(parts[4]) ? parsedPart : NaN
      return { kind: 'navigator', bookId, chapterId, partNumber }
    }
  }

  return { kind: 'book', bookId: '__invalid__' }
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash)
  const heading = useRef<HTMLHeadingElement>(null)

  const route = parseHash(hash)
  const query = new URLSearchParams(hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '')
  const hasFrameTarget = query.has('fragment') || query.has('frame')
  const book =
    route.kind === 'book' || route.kind === 'navigator'
      ? books.find((item) => item.id === route.bookId)
      : undefined

  const title =
    route.kind === 'catalog'
      ? 'Книги'
      : route.kind === 'book'
        ? book?.title ?? 'Книга не найдена'
        : route.kind === 'navigator'
          ? book
            ? `Глава ${book.chapters.find((c) => c.id === route.chapterId)?.number ?? ''} — ${book.title}`
            : 'Книга не найдена'
          : 'Фантомас'

  useEffect(() => {
    const sync = () => setHash(window.location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = route.kind === 'welcome' ? 'Фантомас' : `${title} — Фантомас`
    if (route.kind === 'catalog' || route.kind === 'book') {
      heading.current?.focus()
      window.scrollTo(0, 0)
    } else if (route.kind === 'navigator') {
      window.scrollTo(0, 0)
    }
  }, [hash, title, route.kind])

  if (route.kind === 'welcome') {
    return (
      <main className="welcome">
        <a className="welcome-title" href="#books">Фантомас</a>
      </main>
    )
  }

  if (route.kind === 'navigator') {
    if (!book) {
      return (
        <main className="catalog">
          <a className="back" href="#books">К списку книг</a>
          <h1 ref={heading} tabIndex={-1} style={{ overflowWrap: 'anywhere' }}>Книга не найдена</h1>
          <p>В библиотеке нет книги по этой ссылке.</p>
        </main>
      )
    }
    return (
      <Navigator
        bookId={book.id}
        chapterId={route.chapterId}
        partNumber={route.partNumber}
        initialFragment={hasFrameTarget ? Number(query.get('fragment')) : undefined}
        initialKind={hasFrameTarget ? query.get('frame') ?? '' : undefined}
        onNavigatePart={(nextPart) => {
          window.location.hash = `#books/${encodeURIComponent(book.id)}/chapters/${encodeURIComponent(route.chapterId)}/parts/${nextPart}`
        }}
      />
    )
  }

  const isCatalog = route.kind === 'catalog'

  return (
    <main className="catalog">
      <a className="back" href={!isCatalog ? '#books' : '#welcome'}>
        {!isCatalog ? 'К списку книг' : 'Назад'}
      </a>
      <h1 ref={heading} tabIndex={-1} style={{ overflowWrap: 'anywhere' }}>{title}</h1>
      {isCatalog ? (
        books.length === 0 ? (
          <p>В библиотеке пока нет книг.</p>
        ) : (
          <ol className="book-list">
            {books.map((item) => (
              <li key={item.id}>
                <h2><a href={`#books/${encodeURIComponent(item.id)}`}>{item.title}</a></h2>
                <p>{item.authors.join(', ')}</p>
              </li>
            ))}
          </ol>
        )
      ) : book ? (
        <>
          <p>{book.authors.join(', ')}</p>
          <h2>Оглавление</h2>
          <ol className="book-list" aria-label="Главы" style={{ listStyle: 'none', paddingLeft: 0 }}>
            {book.chapters.map((chapter) => (
              <li key={chapter.id} style={{ overflowWrap: 'anywhere' }}>
                {PUBLISHED_CHAPTER_IDS.has(chapter.id) ? (
                  <a
                    href={`#books/${encodeURIComponent(book.id)}/chapters/${encodeURIComponent(chapter.id)}/parts/1`}
                  >
                    {chapter.title}
                  </a>
                ) : (
                  chapter.title
                )}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p>В библиотеке нет книги по этой ссылке.</p>
      )}
    </main>
  )
}
