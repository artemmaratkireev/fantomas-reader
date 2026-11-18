import { useEffect, useRef, useState } from 'react'
import type { partVocabulary } from '../lib/partVocabulary'

type Part = (typeof partVocabulary)[number]
type Attempt = { id: string; bookId: string; chapterId: string; partNumber: number; completedAt: string; total: number; correct: number; grade: number }
const norm = (text: string) => text.trim().normalize('NFC').toLowerCase().replace(/\s+/g, ' ')
function shuffle<T>(items: readonly T[]) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = result[i]!
    result[i] = result[j]!
    result[j] = item
  }
  return result
}
function makeQuestions(part: Part | undefined) {
  const words = (part?.words ?? []).filter((w) => norm(w.original) && norm(w.translation))
  const translations = new Map(words.map((w) => [norm(w.translation), w.translation.trim()]))
  const seen = new Set<string>()
  return shuffle(words.flatMap((word) => {
    const key = norm(word.original)
    if (seen.has(key)) return []
    seen.add(key)
    const answer = word.translation.trim()
    const value = norm(answer)
    if (words.some((w) => norm(w.original) === key && norm(w.translation) !== value)) return []
    const alternatives = shuffle([...translations].filter(([other]) => !other.includes(value) && !value.includes(other))).slice(0, 2)
    return alternatives.length === 2 ? [{ word: word.original, answer, options: shuffle([answer, ...alternatives.map(([, text]) => text)]) }] : []
  }))
}
function saveAttempt(attempt: Attempt): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('fantomas-vocabulary-exams', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('attempts', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      try {
        const tx = db.transaction('attempts', 'readwrite')
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
        tx.objectStore('attempts').put(attempt)
      } catch (error) { db.close(); reject(error) }
    }
  })
}
export default function VocabularyExam({ target }: { target: Part | undefined }) {
  const [questions, setQuestions] = useState(() => makeQuestions(target))
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState<Attempt | null>(null)
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed'>('saving')
  const next = useRef(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const question = questions[index]
  const back = target ? `#words?${new URLSearchParams({ book: target.bookId, chapter: target.chapterId, part: String(target.partNumber) })}` : '#words'
  useEffect(() => {
    document.title = 'Экзамен — Фантомас'
    heading.current?.focus()
  }, [index, result])
  async function persist(attempt: Attempt) {
    setStatus('saving')
    try { await saveAttempt(attempt); setStatus('saved') }
    catch { setStatus('failed') }
  }
  function answer(choice: string) {
    if (!target || !question || next.current !== index) return
    next.current++
    const score = correct + Number(choice === question.answer)
    setCorrect(score)
    if (index + 1 < questions.length) { setIndex(index + 1); return }
    const attempt = { id: crypto.randomUUID(), bookId: target.bookId, chapterId: target.chapterId, partNumber: target.partNumber, completedAt: new Date().toISOString(), total: questions.length, correct: score, grade: Math.round(10 * score / questions.length) }
    setResult(attempt)
    void persist(attempt)
  }
  return <main className="catalog">
    <a className="back" href={back}>К словам этой части</a>
    <h1 ref={heading} tabIndex={-1}>{result || !question ? 'Экзамен' : `Экзамен · Вопрос ${index + 1} из ${questions.length}`}</h1>
    {target && <p>Глава {target.chapterNumber} · Часть {target.partNumber}</p>}
    {result ? <>
      <p>Правильных ответов: {result.correct} из {result.total}. Оценка: {result.grade}/10.</p>
      <p role="status">{status === 'saved' ? 'Попытка сохранена в этом браузере.' : status === 'saving' ? 'Сохраняем попытку…' : 'Не удалось сохранить попытку.'}</p>
      {status === 'failed' && <button type="button" className="nav-btn" onClick={() => void persist(result)}>Повторить сохранение</button>}
      <button type="button" className="nav-btn" disabled={status === 'saving'} onClick={() => { next.current = 0; setQuestions(makeQuestions(target)); setIndex(0); setCorrect(0); setResult(null) }}>Пройти ещё раз</button>
    </> : question ? <>
      <h2 lang="fr">{question.word}</h2>
      <div style={{ display: 'grid', gap: '0.75rem', overflowWrap: 'anywhere' }}>
        {question.options.map((option) => <button type="button" className="nav-btn" key={option} onClick={() => answer(option)}>{option}</button>)}
      </div>
    </> : <p>Для этой части нет слов с достаточным количеством разных вариантов перевода.</p>}
  </main>
}
