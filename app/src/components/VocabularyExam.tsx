import { useEffect, useRef, useState } from 'react'
import { partVocabulary } from '../lib/partVocabulary'

type Part = (typeof partVocabulary)[number]
type Answer = { word: string; choice: string; correctTranslation: string }
type Attempt = { id: string; bookId: string; chapterId: string; partNumber: number; scope?: 'chapter'; completedAt: string; total: number; correct: number; grade: number; answers?: Answer[] }
const chapterSize = 20
const norm = (s: string) => s.trim().normalize('NFC').toLowerCase().replace(/\s+/g, ' ')
function shuffle<T>(items: readonly T[]) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = a[i]!
    a[i] = a[j]!
    a[j] = item
  }
  return a
}
function makeQuestions(parts: readonly Part[], chapter: boolean) {
  const words = parts.flatMap((part) => [...part.words]).filter((w) => norm(w.original) && norm(w.translation))
  const translations = new Map(words.map((w) => [norm(w.translation), w.translation.trim()]))
  const seen = new Set<string>()
  const questions = shuffle(words.flatMap((word) => {
    const key = norm(word.original)
    if (seen.has(key)) return []
    seen.add(key)
    const answer = word.translation.trim()
    const value = norm(answer)
    if (words.some((w) => norm(w.original) === key && norm(w.translation) !== value)) return []
    const alternatives = shuffle([...translations].filter(([other]) => !other.includes(value) && !value.includes(other))).slice(0, 2)
    return alternatives.length === 2 ? [{ word: word.original, answer, options: shuffle([answer, ...alternatives.map(([, text]) => text)]) }] : []
  }))
  return chapter ? (questions.length >= chapterSize ? questions.slice(0, chapterSize) : []) : questions
}
function attemptsTransaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('fantomas-vocabulary-exams', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('attempts', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      try {
        const tx = db.transaction('attempts', mode)
        tx.onabort = () => { db.close(); reject(tx.error) }
        const operation = run(tx.objectStore('attempts'))
        tx.oncomplete = () => { db.close(); resolve(operation.result) }
      } catch (error) { db.close(); reject(error) }
    }
  })
}
function AnswerReview({ answers }: { answers: Answer[] }) {
  return <ol>{answers.map(({ word, choice, correctTranslation }) => {
    const correct = choice === correctTranslation
    const color = correct ? undefined : '#fca5a5'
    return <li key={word} data-answer-correct={String(correct)}>
      <span lang="fr" style={{ color }}>{word}</span> — ваш ответ: <span lang="ru" style={{ color }}>{choice}</span>. {correct ? 'Верно.' : <>Неверно. Правильный ответ: <span lang="ru" style={{ color: '#a8e8ba' }}>{correctTranslation}</span>.</>}
    </li>
  })}</ol>
}
export default function VocabularyExam({ target }: { target: Part | undefined }) {
  const query = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  const chapter = query.get('scope') === 'chapter'
  const chapterParts = target ? partVocabulary.filter((part) => part.bookId === target.bookId && part.chapterId === target.chapterId) : []
  const lastPart = target !== undefined && chapterParts.every((part) => part.partNumber <= target.partNumber)
  const buildQuestions = () => makeQuestions(chapter ? chapterParts : target ? [target] : [], chapter)
  const [questions, setQuestions] = useState(buildQuestions)
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState<Attempt | null>(null)
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed'>('saving')
  const [history, setHistory] = useState<Attempt[] | 'error' | null>(null)
  const [revision, setRevision] = useState(0)
  const answers = useRef<Answer[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  const question = questions[index]
  const title = chapter ? 'Экзамен по главе' : 'Экзамен'
  const params = target ? new URLSearchParams({ book: target.bookId, chapter: target.chapterId, part: String(target.partNumber) }) : null
  const back = params ? `#words?${params}` : '#words'
  useEffect(() => {
    document.title = `${title} — Фантомас`
    heading.current?.focus()
  }, [index, result, title])
  useEffect(() => {
    if (!target) return
    let active = true
    void attemptsTransaction('readonly', (store) => store.getAll()).then((rows: Attempt[]) => {
      if (active) setHistory(rows.filter((row) => row.bookId === target.bookId && row.chapterId === target.chapterId && (chapter ? row.scope === 'chapter' : row.scope !== 'chapter' && row.partNumber === target.partNumber)).sort((a, b) => b.completedAt.localeCompare(a.completedAt)))
    }).catch(() => { if (active) setHistory('error') })
    return () => { active = false }
  }, [target, chapter, revision])
  async function persist(attempt: Attempt) {
    setStatus('saving')
    try {
      await attemptsTransaction('readwrite', (store) => store.put(attempt))
      setStatus('saved')
      setRevision((n) => n + 1)
    } catch { setStatus('failed') }
  }
  function answer(choice: string) {
    if (!target || !question || answers.current.length !== index) return
    answers.current.push({ word: question.word, choice, correctTranslation: question.answer })
    if (index + 1 < questions.length) { setIndex(index + 1); return }
    const snapshot = [...answers.current]
    const correct = snapshot.filter((row) => row.choice === row.correctTranslation).length
    const attempt: Attempt = { id: crypto.randomUUID(), bookId: target.bookId, chapterId: target.chapterId, partNumber: target.partNumber, ...(chapter ? { scope: 'chapter' as const } : {}), completedAt: new Date().toISOString(), total: questions.length, correct, grade: Math.round(10 * correct / questions.length), answers: snapshot }
    setResult(attempt)
    void persist(attempt)
  }
  return <main className="catalog">
    <a className="back" href={back}>К словам этой части</a>
    <h1 ref={heading} tabIndex={-1}>{result || !question ? title : `${title} · Вопрос ${index + 1} из ${questions.length}`}</h1>
    {target && <p>Глава {target.chapterNumber}{!chapter && ` · Часть ${target.partNumber}`}</p>}
    {result ? <>
      <p>Правильных ответов: {result.correct} из {result.total}. Неправильных: {result.total - result.correct}. Оценка: {result.grade}/10.</p>
      <p role="status">{status === 'saved' ? 'Попытка сохранена в этом браузере.' : status === 'saving' ? 'Сохраняем попытку…' : 'Не удалось сохранить попытку.'}</p>
      {status === 'failed' && <button type="button" className="nav-btn" onClick={() => void persist(result)}>Повторить сохранение</button>}
      <button type="button" className="nav-btn" disabled={status === 'saving'} onClick={() => { answers.current = []; setQuestions(buildQuestions()); setIndex(0); setResult(null) }}>Пройти ещё раз</button>
      <h2 style={{ marginTop: '32px' }}>Разбор ответов</h2>
      {result.answers && <AnswerReview answers={result.answers} />}
    </> : question ? <>
      <h2 lang="fr">{question.word}</h2>
      <div style={{ display: 'grid', gap: '0.75rem', overflowWrap: 'anywhere' }}>
        {question.options.map((option) => <button type="button" className="nav-btn" key={option} onClick={() => answer(option)}>{option}</button>)}
      </div>
    </> : <p>{chapter ? 'Для экзамена по главе нужно не менее 20 разных слов с однозначными вариантами перевода.' : 'Для этой части нет слов с достаточным количеством разных вариантов перевода.'}</p>}
    {target && <section aria-labelledby="exam-history-heading">
      <h2 id="exam-history-heading">Предыдущие результаты</h2>
      {history === null ? <p>Загружаем результаты…</p> : history === 'error' ? <p role="alert">Не удалось прочитать историю попыток.</p> : history.length === 0 ? <p>Для этой {chapter ? 'главы' : 'части'} пока нет завершённых попыток.</p> : <ol>
        {history.map((row) => <li key={row.id}><details>
          <summary><time dateTime={row.completedAt}>{new Date(row.completedAt).toLocaleString('ru-RU')}</time> — правильных ответов: {row.correct} из {row.total}; оценка: {row.grade}/10. Посмотреть ответы</summary>
          {row.answers ? <AnswerReview answers={row.answers} /> : <p>Подробные ответы для этой попытки не сохранялись.</p>}
        </details></li>)}
      </ol>}
    </section>}
    {!chapter && lastPart && result && status !== 'saving' && params && <p><a href={`#words?${params}&exam=1&scope=chapter`}>Экзамен по главе</a></p>}
  </main>
}
