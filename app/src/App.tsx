import { useEffect, useRef, useState } from 'react'
import books from 'virtual:library-toc'

export default function App() {
  const [hash, setHash] = useState(window.location.hash)
  const heading = useRef<HTMLHeadingElement>(null)
  const isCatalog = hash === '#books'
  const isBook = hash.startsWith('#books/')
  const book = isBook ? books.find((item) => hash === `#books/${encodeURIComponent(item.id)}`) : undefined
  const title = isCatalog ? 'Книги' : isBook ? book?.title ?? 'Книга не найдена' : 'Фантомас'

  useEffect(() => {
    const sync = () => setHash(window.location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = isCatalog || isBook ? `${title} — Фантомас` : 'Фантомас'
    if (isCatalog || isBook) {
      heading.current?.focus()
      window.scrollTo(0, 0)
    }
  }, [hash, title, isCatalog, isBook])

  if (!isCatalog && !isBook) return (
    <main className="welcome">
      <a className="welcome-title" href="#books">Фантомас</a>
    </main>
  )

  return (
    <main className="catalog">
      <a className="back" href={isBook ? '#books' : '#welcome'}>{isBook ? 'К списку книг' : 'Назад'}</a>
      <h1 ref={heading} tabIndex={-1} style={{ overflowWrap: 'anywhere' }}>{title}</h1>
      {isCatalog ? books.length === 0 ? <p>В библиотеке пока нет книг.</p> : (
        <ol className="book-list">
          {books.map((item) => (
            <li key={item.id}>
              <h2><a href={`#books/${encodeURIComponent(item.id)}`}>{item.title}</a></h2>
              <p>{item.authors.join(', ')}</p>
            </li>
          ))}
        </ol>
      ) : book ? (
        <>
          <p>{book.authors.join(', ')}</p>
          <h2>Оглавление</h2>
          <p>Чтение глав пока недоступно.</p>
          <ol className="book-list" aria-label="Главы" style={{ listStyle: 'none', paddingLeft: 0 }}>
            {book.chapters.map((chapter) => <li key={chapter.id} style={{ overflowWrap: 'anywhere' }}>{chapter.title}</li>)}
          </ol>
        </>
      ) : <p>В библиотеке нет книги по этой ссылке.</p>}
    </main>
  )
}
