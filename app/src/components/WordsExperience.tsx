import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import WordsScrollToggle from './WordsScrollToggle'

const WordCloud = lazy(() => import('./WordCloud'))

export default function WordsExperience({ children }: { children: ReactNode }) {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const sync = () => setHash(window.location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const path = hash.split('?')[0]
  const query = new URLSearchParams(hash.split('?')[1] ?? '')
  const wordsPage = path === '#words' || path === '#statistics/words'
  if (wordsPage && query.get('view') === 'cloud') {
    return <Suspense fallback={<main className="catalog"><a href="#words">К словам</a><p role="status">Загрузка 3D-облака…</p></main>}><WordCloud /></Suspense>
  }
  const showLinks = wordsPage && query.get('exam') !== '1'
  const cloudLink = (position: string) => <nav aria-label={`3D-облако: ${position}`} style={{ padding: '1rem', textAlign: 'center' }}>
    <a href="#words?view=cloud" style={{ fontSize: '1.125rem' }}>3D-облако экзаменационных слов</a>
  </nav>
  return <>
    {showLinks && cloudLink('вверху страницы')}
    {children}
    {showLinks && cloudLink('внизу страницы')}
    {showLinks && <WordsScrollToggle key={hash} />}
  </>
}
