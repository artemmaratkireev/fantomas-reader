import { useEffect, useState } from 'react'
import { partVocabulary } from '../lib/partVocabulary'
import { reverseVocabulary, isChapterComplete } from '../lib/releasedContent'
import { chapterReverseVocabulary } from '../lib/chapterReverseVocabulary'
import VocabularyExam from './VocabularyExam'

type Part = (typeof partVocabulary)[number]
const hasReverse = (part: Part) => reverseVocabulary(part).length === 10
const hasChapterReverse = (part: Part) => isChapterComplete(part.bookId, part.chapterId) && chapterReverseVocabulary(part, partVocabulary).length === 20
const normalize = (text: string) => text.normalize('NFC').toLowerCase().trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const unaccent = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '')

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = result[i]!
    result[i] = result[j]!
    result[j] = item
  }
  return result
}

// Count one insertion, deletion, substitution, or adjacent transposition as a typo.
function oneTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  if (a.length > b.length) return oneTypo(b, a)
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1)
  return i < a.length && (a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)))
}

function gradeAnswer(input: string, expected: string, words: readonly { original: string }[]) {
  const a = normalize(input)
  const b = normalize(expected)
  if (a === b) return 1
  if (!a || a.includes(' ') || words.some((word) => normalize(word.original) === a)) return 0
  return unaccent(a) === unaccent(b) || oneTypo(a, b) ? 0.5 : 0
}

type ReverseAnswer = { prompt: string; expected: string; input: string; points: number }
type ReverseAttempt = { date: string; answers: ReverseAnswer[] }
const totalPoints = (answers: ReverseAnswer[]) => answers.reduce((sum, answer) => sum + answer.points, 0)

function ReverseReview({ answers }: { answers: ReverseAnswer[] }) {
  return <ol>{answers.map((answer) => {
    const color = answer.points === 1 ? undefined : answer.points === 0.5 ? '#fde047' : '#fca5a5'
    return <li key={answer.expected} data-reverse-points={answer.points}>
      <span lang="ru" style={{ color }}>{answer.prompt}</span> — ваш ответ: <span lang="fr" data-review-role="input" style={{ color }}>{answer.input || '—'}</span>. {answer.points === 1 ? 'Верно.' : answer.points === 0.5 ? 'Пол-ошибки.' : 'Ошибка.'} Эталон: <span lang="fr" data-review-role="expected" style={{ color: '#a8e8ba' }}>{answer.expected}</span>. Баллы: {answer.points}.
    </li>
  })}</ol>
}

function ReverseExam({ target, chapter = false }: { target: Part; chapter?: boolean }) {
  const buildWords = () => shuffle(chapter ? chapterReverseVocabulary(target, partVocabulary) : reverseVocabulary(target))
  const [reverseWords, setReverseWords] = useState(buildWords)
  const key = `fantomas-reverse-exam:${target.bookId}:${target.chapterId}:${chapter ? 'chapter' : target.partNumber}`
  const title = chapter ? 'Обратный экзамен по главе' : 'Экзамен (обратный)'
  const [history, setHistory] = useState<ReverseAttempt[]>(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(stored) ? stored : []
    } catch { return [] }
  })
  const [answers, setAnswers] = useState<ReverseAnswer[]>([])
  const [input, setInput] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)
  const question = reverseWords[answers.length]
  const back = new URLSearchParams({ book: target.bookId, chapter: target.chapterId, part: String(target.partNumber) })
  useEffect(() => { document.title = `${title} — Фантомас` }, [title])
  function submitAnswer(value: string) {
    if (!question) return
    const next = [...answers, { prompt: question.translation, expected: question.original, input: value.trim(), points: gradeAnswer(value, question.original, reverseWords) }]
    setAnswers(next)
    setInput('')
    if (next.length === reverseWords.length) {
      const updated = [{ date: new Date().toISOString(), answers: next }, ...history]
      setHistory(updated)
      try { localStorage.setItem(key, JSON.stringify(updated)); setSaveFailed(false) } catch { setSaveFailed(true) }
    }
  }
  return <main className="catalog">
    <a className="back" href={`#words?${back}`}>{chapter ? 'К словам главы' : 'К словам этой части'}</a>
    <h1>{title}</h1>
    <p>Глава {target.chapterNumber}{!chapter && ` · Часть ${target.partNumber}`}</p>
    {question ? <form onSubmit={(event) => {
      event.preventDefault()
      if (input.trim()) submitAnswer(input)
    }}>
      <p>Вопрос {answers.length + 1} из {reverseWords.length}. Введите одно французское слово в форме из текста, без артикля.</p>
      <div style={{ display: 'grid', gap: '12px', fontSize: '16pt', minWidth: 0 }}>
        <label htmlFor="reverse-answer">{question.translation}</label>
        <input id="reverse-answer" lang="fr" value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} autoComplete="off" style={{ font: 'inherit', fontSize: 'calc(1em + 8pt)', width: '100%', minWidth: 0, padding: '8px 10px' }} />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '12px' }}>
        <button className="nav-btn" type="button" onClick={() => submitAnswer('')}>Пропустить</button>
        <button className="nav-btn" type="submit" disabled={!input.trim()}>Ответить</button>
      </div>
    </form> : <>
      <p>Оценка: {totalPoints(answers)}/{reverseWords.length}.</p>
      {saveFailed && <p role="alert">Не удалось сохранить попытку в этом браузере.</p>}
      <button type="button" className="nav-btn" onClick={() => { setReverseWords(buildWords()); setAnswers([]); setInput(''); setSaveFailed(false) }}>Пройти ещё раз</button>
      <h2 style={{ marginTop: '32px' }}>Разбор ответов</h2>
      <ReverseReview answers={answers} />
    </>}
    <h2 style={{ marginTop: '32px' }}>Предыдущие результаты</h2>
    {history.length === 0 ? <p>Пока нет завершённых попыток.</p> : <ol>{history.map((attempt) => <li key={attempt.date}><details>
      <summary>{new Date(attempt.date).toLocaleString('ru-RU')} — {totalPoints(attempt.answers)}/{attempt.answers.length}. Посмотреть ответы</summary>
      <ReverseReview answers={attempt.answers} />
    </details></li>)}</ol>}
  </main>
}

const chapterGroups = new Map<string, Part[]>()
for (const part of partVocabulary) {
  const key = JSON.stringify([part.bookId, part.chapterId])
  const group = chapterGroups.get(key) ?? []
  group.push(part)
  chapterGroups.set(key, group)
}
const chapterExams = Array.from(chapterGroups.values()).flatMap((parts) => {
  const first = parts[0]
  if (!first || !isChapterComplete(first.bookId, first.chapterId)) return []
  if (parts.reduce((total, part) => total + part.words.length, 0) < 20) return []
  return [parts.reduce((last, part) => part.partNumber > last.partNumber ? part : last)]
})

export default function WordsStatistics({ hash }: { hash: string }) {
  const query = new URLSearchParams(hash.split('?')[1] ?? '')
  const exam = query.get('exam') === '1'
  const hasTarget = ['book', 'chapter', 'part'].some((key) => query.has(key))
  const target = partVocabulary.find((set) => set.bookId === query.get('book') && set.chapterId === query.get('chapter') && String(set.partNumber) === query.get('part'))
  const targetId = target ? `${target.bookId}-${target.chapterId}-${target.partNumber}-heading` : 'words-heading'
  useEffect(() => {
    if (exam) return
    document.title = 'Слова — Фантомас'
    const heading = document.getElementById(targetId)
    heading?.focus({ preventScroll: true })
    if (targetId === 'words-heading') window.scrollTo(0, 0)
    else heading?.scrollIntoView({ block: 'start' })
  }, [hash, targetId, exam])
  if (exam && query.get('mode') === 'reverse' && query.get('scope') === 'chapter') {
    if (target && hasChapterReverse(target)) return <ReverseExam key={hash} target={target} chapter />
    return <main className="catalog"><a href="#words">К словам</a><p role="alert">Обратный экзамен по этой главе пока недоступен.</p></main>
  }
  if (exam && query.get('mode') === 'reverse' && !query.has('scope') && target && hasReverse(target)) return <ReverseExam key={hash} target={target} />
  if (exam) return <VocabularyExam key={hash} target={target} />
  const chapterLink = (part: Part) => `#words?${new URLSearchParams({ book: part.bookId, chapter: part.chapterId, part: String(part.partNumber), exam: '1', scope: 'chapter' })}`
  return <main className="catalog">
    <a className="back" href="#books">К списку книг</a>
    <h1 id="words-heading" tabIndex={-1}>Слова</h1>
    {chapterExams.length > 0 && <nav aria-label="Экзамены по главам">
      <h2>Экзамены по главам</h2>
      <ul>{chapterExams.map((part) => <li key={JSON.stringify([part.bookId, part.chapterId])}>
        <a href={chapterLink(part)}>Экзамен по главе {part.chapterNumber} — {part.bookTitle}</a>
        {hasChapterReverse(part) && <> · <a href={`${chapterLink(part)}&mode=reverse`}>Обратный экзамен по главе {part.chapterNumber}</a></>}
      </li>)}</ul>
    </nav>}
    <p>По 10 ключевых знаменательных слов из каждой добавленной части. Формы слов сохранены как в тексте, перевод дан по контексту.</p>
    <p>Произношение приблизительное: знак ◌́ обозначает ударение, ◌̃ — носовой гласный. Это учебная подсказка, а не точная фонетическая транскрипция.</p>
    {hasTarget && !target && <p role="alert">Слова для части по этой ссылке пока не найдены. Ниже показаны доступные подборки.</p>}
    {partVocabulary.map((set) => {
      const id = `${set.bookId}-${set.chapterId}-${set.partNumber}`
      const params = new URLSearchParams({ book: set.bookId, chapter: set.chapterId, part: String(set.partNumber), exam: '1' })
      return <section key={id} aria-labelledby={`${id}-heading`} style={{ marginTop: '2rem', overflowWrap: 'anywhere' }}>
        <h2 lang="fr">{set.bookTitle}</h2>
        <h3 id={`${id}-heading`} tabIndex={-1}>Глава {set.chapterNumber} · Часть {set.partNumber} · {set.words.length} слов</h3>
        <p><a href={`#books/${encodeURIComponent(set.bookId)}/chapters/${encodeURIComponent(set.chapterId)}/parts/${set.partNumber}`}>Открыть часть в навигаторе</a></p>
        <p><a href={`#words?${params}`}>{hasReverse(set) ? 'Экзамен (прямой)' : 'Экзамен'}</a></p>
        {hasReverse(set) && <p><a href={`#words?${params}&mode=reverse`}>Экзамен (обратный)</a></p>}
        {chapterExams.includes(set) && <p><a href={chapterLink(set)}>Экзамен по главе</a>{hasChapterReverse(set) && <> · <a href={`${chapterLink(set)}&mode=reverse`}>Обратный экзамен по главе</a></>}</p>}
        <ol>{set.words.map((word) => <li key={word.original} style={{ marginBottom: '1.25rem' }}>
          <div lang="fr" style={{ fontSize: '16pt' }}><strong>{word.original}</strong></div>
          <div lang="ru" style={{ color: '#8bd5ff', marginTop: '0.25rem', fontSize: '16pt' }}>{word.pronunciation}</div>
          <div lang="ru" style={{ marginTop: '0.25rem', fontSize: '16pt' }}>{word.translation}</div>
        </li>)}</ol>
      </section>
    })}
  </main>
}
