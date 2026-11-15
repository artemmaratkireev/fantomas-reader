import { useEffect, useRef, useState } from 'react'
import catalog from '../../content/catalog.json'

type Book = { id: string; title: string; authors: string[] }
const manifests = import.meta.glob<Book>('../../content/books/*/book.json', {
  eager: true, import: 'default',
})
const books = catalog.books.map((entry) => {
  const book = manifests[`../../content/${entry.manifest}`]
  if (!book || book.id !== entry.id) throw new Error(`Invalid book: ${entry.id}`)
  return book
})

export default function App() {
  const [showBooks, setShowBooks] = useState(window.location.hash === '#books')
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const sync = () => setShowBooks(window.location.hash === '#books')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = showBooks ? 'Книги — Фантомас' : 'Фантомас'
    if (showBooks) heading.current?.focus()
  }, [showBooks])

  if (!showBooks) return (
    <main className="welcome">
      <a className="welcome-title" href="#books">Фантомас</a>
    </main>
  )

  return (
    <main className="catalog">
      <a className="back" href="#welcome">Назад</a>
      <h1 ref={heading} tabIndex={-1}>Книги</h1>
      {books.length === 0 ? <p>В библиотеке пока нет книг.</p> : (
        <ol className="book-list">
          {books.map((book) => (
            <li key={book.id}>
              <h2>{book.title}</h2>
              <p>{book.authors.join(', ')}</p>
            </li>
          ))}
        </ol>
      )}
    </main>
  )
}
