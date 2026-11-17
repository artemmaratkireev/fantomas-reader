import { useEffect } from 'react'
import { partVocabulary } from '../lib/partVocabulary'

export default function WordsStatistics({ hash }: { hash: string }) {
  const query = new URLSearchParams(hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '')
  const hasTarget = query.has('book') || query.has('chapter') || query.has('part')
  const target = hasTarget ? partVocabulary.find((set) =>
    set.bookId === query.get('book') && set.chapterId === query.get('chapter') &&
    String(set.partNumber) === query.get('part')) : undefined
  const targetId = target ? `${target.bookId}-${target.chapterId}-${target.partNumber}-heading` : 'words-heading'

  useEffect(() => {
    document.title = 'Слова — Фантомас'
    const heading = document.getElementById(targetId)
    heading?.focus({ preventScroll: true })
    if (targetId === 'words-heading') window.scrollTo(0, 0)
    else heading?.scrollIntoView({ block: 'start' })
  }, [hash, targetId])

  return <main className="catalog">
    <a className="back" href="#books">К списку книг</a>
    <h1 id="words-heading" tabIndex={-1}>Слова</h1>
    <p>По 10 ключевых знаменательных слов из каждой добавленной части. Формы слов сохранены как в тексте, перевод дан по контексту.</p>
    <p>Произношение приблизительное: знак ◌́ обозначает ударение, ◌̃ — носовой гласный. Это учебная подсказка, а не точная фонетическая транскрипция.</p>
    {hasTarget && !target && <p role="alert">Слова для части по этой ссылке пока не найдены. Ниже показаны доступные подборки.</p>}
    {partVocabulary.map((set) => {
      const id = `${set.bookId}-${set.chapterId}-${set.partNumber}`
      return <section key={id} aria-labelledby={`${id}-heading`} style={{ marginTop: '2rem', overflowWrap: 'anywhere' }}>
        <h2 lang="fr">{set.bookTitle}</h2>
        <h3 id={`${id}-heading`} tabIndex={-1}>Глава {set.chapterNumber} · Часть {set.partNumber} · {set.words.length} слов</h3>
        <p><a href={`#books/${encodeURIComponent(set.bookId)}/chapters/${encodeURIComponent(set.chapterId)}/parts/${set.partNumber}`}>Открыть часть в навигаторе</a></p>
        <ol>
          {set.words.map((word) => <li key={word.original} style={{ marginBottom: '1.25rem' }}>
            <div lang="fr" style={{ fontSize: '16pt' }}><strong>{word.original}</strong></div>
            <div lang="ru" style={{ color: '#8bd5ff', marginTop: '0.25rem', fontSize: '16pt' }}>{word.pronunciation}</div>
            <div lang="ru" style={{ marginTop: '0.25rem', fontSize: '16pt' }}>{word.translation}</div>
          </li>)}
        </ol>
      </section>
    })}
  </main>
}
