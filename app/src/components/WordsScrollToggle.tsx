import { useEffect, useState } from 'react'

export default function WordsScrollToggle() {
  const [position, setPosition] = useState({ bottom: false, scrollable: true })
  useEffect(() => {
    const update = () => {
      const root = document.scrollingElement ?? document.documentElement
      const maximum = Math.max(0, root.scrollHeight - window.innerHeight)
      const next = { bottom: maximum > 2 && maximum - window.scrollY <= 32, scrollable: maximum > 2 }
      setPosition((current) => current.bottom === next.bottom && current.scrollable === next.scrollable ? current : next)
    }
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    const observer = new ResizeObserver(update)
    observer.observe(document.body)
    observer.observe(document.documentElement)
    update()
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      observer.disconnect()
    }
  }, [])
  const label = position.bottom ? 'В начало страницы' : 'В конец страницы'
  return <button type="button" aria-label={label} title={label} disabled={!position.scrollable} onClick={() => {
    const root = document.scrollingElement ?? document.documentElement
    window.scrollTo({ top: position.bottom ? 0 : Math.max(0, root.scrollHeight - window.innerHeight), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }} style={{ position: 'fixed', right: 'max(1rem, env(safe-area-inset-right))', bottom: 'max(1.25rem, env(safe-area-inset-bottom))', zIndex: 100, display: 'grid', placeItems: 'center', width: '52px', height: '52px', padding: '12px', borderRadius: '50%', border: '1px solid #8bd5ff', background: '#10253a', color: '#d9f2ff', boxShadow: '0 4px 18px #0008', cursor: position.scrollable ? 'pointer' : 'default', opacity: position.scrollable ? 1 : 0.45 }}>
    <svg aria-hidden="true" focusable="false" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: position.bottom ? 'rotate(180deg)' : undefined }}>
      <path d="M12 4v16M5 13l7 7 7-7" />
    </svg>
  </button>
}
