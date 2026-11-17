/// <reference types="vite/client" />

export default function BuildVersion() {
  const value = import.meta.env.VITE_BUILD_SHA ?? ''
  const sha = /^[a-f0-9]{40}$/i.test(value) ? value : ''

  return (
    <footer
      aria-label="Версия сборки"
      style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', color: 'inherit', overflowWrap: 'anywhere' }}
    >
      Сборка: <span title={sha || 'SHA коммита не определён при сборке'}>{sha ? sha.slice(0, 7) : 'версия неизвестна'}</span>
    </footer>
  )
}
