import { useEffect, useState } from 'react'
import { partVocabulary } from '../lib/partVocabulary'
import VocabularyExam from './VocabularyExam'

type Part = (typeof partVocabulary)[number]
const hasReverse = (part: Part) => part.bookId === 'le-pendu-de-londres' && part.chapterId === 'le-pendu-de-londres-ch017' && part.partNumber === 1
const normalize = (text: string) => text.normalize('NFC').toLowerCase().trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const unaccent = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '')

// Count one insertion, deletion, substitution, or adjacent transposition as a typo.
function oneTypo(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  if (a.length > b.length) return oneTypo(b, a)
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1)
  return i < a.length && (a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)))
}

function gradeAnswer(input: string, expected: string, part: Part) {
  const a = normalize(input)
  const b = normalize(expected)
  if (a === b) return 1
  if (!a || part.words.some((word) => normalize(word.original) === a)) return 0
  if (unaccent(a) === unaccent(b)) return 0.5
  const entered = a.split(' ')
  const correct = b.split(' ')
  const differences = correct.flatMap((word, index) => word === entered[index] ? [] : [index])
  if (entered.length === correct.length && differences.length === 1) {
    const i = differences[0]!
    if (correct[i]!.length >= 4 && oneTypo(entered[i]!, correct[i]!)) return 0.5
    if (i === 0 && /^(un|une|le|la|les|des)$/.test(correct[i]!) && /^(un|une|le|la|les|des)$/.test(entered[i]!)) return 0.5
  }
  if (entered.length + 1 === correct.length && /^(un|une|le|la|les|des)$/.test(correct[0]!) && entered.join(' ') === correct.slice(1).join(' ')) return 0.5
  return 0
}

type ReverseAnswer = { prompt: string; expected: string; input: string; points: number }
type ReverseAttempt = { date: string; answers: ReverseAnswer[] }
const totalPoints = (answers: ReverseAnswer[]) => answers.reduce((sum, answer) => sum + answer.points, 0)

function ReverseReview({ answers }: { answers: ReverseAnswer[] }) {
  return <ol>{answers.map((answer) => <li key={answer.expected}>
    {answer.prompt} — ваш ответ: <span lang="fr">{answer.input || '—'}</span>. {answer.points === 1 ? 'Верно.' : answer.points === 0.5 ? 'Пол-ошибки.' : 'Ошибка.'} Эталон: <span lang="fr">{answer.expected}</span>. Баллы: {answer.points}.
  </li>)}</ol>
}

function ReverseExam({ target }: { target: Part }) {
  const key = `fantomas-reverse-exam:${target.bookId}:${target.chapterId}:${target.partNumber}`
  const [history, setHistory] = useState<ReverseAttempt[]>(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(stored) ? stored : []
    } catch { return [] }
  })
  const [answers, setAnswers] = useState<ReverseAnswer[]>([])
  const [input, setInput] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)
  const question = target.words[answers.length]
  const back = new URLSearchParams({ book: target.bookId, chapter: target.chapterId, part: String(target.partNumber) })
  useEffect(() => { document.title = 'Экзамен (обратный) — Фантомас' }, [])
  return <main className="catalog">
    <a className="back" href={`#words?${back}`}>К словам этой части</a>
    <h1>Экзамен (обратный)</h1>
    <p>Глава {target.chapterNumber} · Часть {target.partNumber}</p>
    {question ? <form onSubmit={(event) => {
      event.preventDefault()
      const next = [...answers, { prompt: question.translation, expected: question.original, input: input.trim(), points: gradeAnswer(input, question.original, target) }]
      setAnswers(next)
      setInput('')
      if (next.length === target.words.length) {
        const updated = [{ date: new Date().toISOString(), answers: next }, ...history]
        setHistory(updated)
        try { localStorage.setItem(key, JSON.stringify(updated)); setSaveFailed(false) } catch { setSaveFailed(true) }
      }
    }}>
      <p>Вопрос {answers.length + 1} из {target.words.length}. Введите французское слово или выражение в форме из текста.</p>
      <label htmlFor="reverse-answer">{question.translation}</label>{' '}
      <input id="reverse-answer" lang="fr" value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} autoComplete="off" />{' '}
      <button className="nav-btn" type="submit">{input.trim() ? 'Ответить' : 'Пропустить'}</button>
    </form> : <>
      <p>Оценка: {totalPoints(answers)}/10.</p>
      {saveFailed && <p role="alert">Не удалось сохранить попытку в этом браузере.</p>}
      <h2>Разбор ответов</h2>
      <ReverseReview answers={answers} />
      <button type="button" className="nav-btn" onClick={() => setAnswers([])}>Пройти ещё раз</button>
    </>}
    <h2>Предыдущие результаты</h2>
    {history.length === 0 ? <p>Пока нет завершённых попыток.</p> : <ol>{history.map((attempt) => <li key={attempt.date}><details>
      <summary>{new Date(attempt.date).toLocaleString('ru-RU')} — {totalPoints(attempt.answers)}/10. Посмотреть ответы</summary>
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
        {chapterExams.includes(set) && <p><a href={chapterLink(set)}>Экзамен по главе</a></p>}
        <ol>{set.words.map((word) => <li key={word.original} style={{ marginBottom: '1.25rem' }}>
          <div lang="fr" style={{ fontSize: '16pt' }}><strong>{word.original}</strong></div>
          <div lang="ru" style={{ color: '#8bd5ff', marginTop: '0.25rem', fontSize: '16pt' }}>{word.pronunciation}</div>
          <div lang="ru" style={{ marginTop: '0.25rem', fontSize: '16pt' }}>{word.translation}</div>
        </li>)}</ol>
      </section>
    })}
  </main>
}
