import { useEffect } from 'react'
import { partVocabulary } from '../lib/partVocabulary'
import VocabularyExam from './VocabularyExam'

const chapterGroups = new Map<string, (typeof partVocabulary)[number][]>()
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
  if (exam) return <VocabularyExam key={hash} target={target} />
  const chapterLink = (part: (typeof partVocabulary)[number]) => `#words?${new URLSearchParams({ book: part.bookId, chapter: part.chapterId, part: String(part.partNumber), exam: '1', scope: 'chapter' })}`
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
        <p><a href={`#words?${params}`}>Экзамен</a></p>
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
