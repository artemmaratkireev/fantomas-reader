import { useEffect, useState } from 'react'
import books from 'virtual:library-toc'
import App from '../App'
import WordsStatistics from './WordsStatistics'
import { exportHistory, importHistory, readHistory, type History, type Position } from '../lib/statisticsDb'
import { settleStatistics } from '../lib/useReadingStatistics'

const labels = { fr: 'Французский оригинал', pron: 'Произношение', ru: 'Русский перевод' }
const duration = (ms: number) => `${Math.floor(ms / 3600000)} ч ${Math.floor(ms / 60000) % 60} мин ${Math.floor(ms / 1000) % 60} с`
function StatisticsPage() {
  useEffect(() => {
    document.title = 'Статистика — Фантомас'
    document.getElementById('statistics-page-heading')?.focus()
    window.scrollTo(0, 0)
  }, [])
  return <main className="catalog">
    <a className="back" href="#books">К списку книг</a>
    <h1 id="statistics-page-heading" tabIndex={-1}>Статистика</h1>
    <nav aria-label="Разделы статистики">
      <ul>
        <li><a href="#statistics/time">Время</a></li>
      </ul>
    </nav>
  </main>
}
function TimeStatistics() {
  const [history, setHistory] = useState<History>({ sessions: [], visits: [] })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function refresh() {
    setLoading(true)
    try { await settleStatistics(); setHistory(await readHistory()); setError('') }
    catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    document.title = 'Время — Фантомас'
    document.getElementById('statistics-heading')?.focus()
    window.scrollTo(0, 0)
    void refresh()
  }, [])
  const position = (bookId: string, p: Position) => <p><a href={`#books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(p.chapter)}/parts/${p.part}?fragment=${p.fragment}&frame=${encodeURIComponent(p.kind)}`}>{p.chapter} · часть {p.part} · фрагмент {p.fragment} · {labels[p.kind]}<br />{p.excerpt}</a></p>
  async function backup() {
    setBusy(true)
    try {
      await settleStatistics()
      const bytes = await exportHistory()
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/vnd.sqlite3' }))
      const link = document.createElement('a'); link.href = url; link.download = `fantomas-statistics-${new Date().toISOString().slice(0,10)}.sqlite`; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch (e) { setError(String(e)) } finally { setBusy(false) }
  }
  async function restore(file: File) {
    if (!window.confirm('Добавить историю из резервной копии? Текущие записи не удаляются; записи с теми же идентификаторами объединяются.')) return
    setBusy(true)
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('Максимальный размер копии — 20 МиБ.')
      await importHistory(new Uint8Array(await file.arrayBuffer()))
      setMessage('Резервная копия объединена с историей.')
      await refresh()
    } catch (e) { setError(String(e)) } finally { setBusy(false) }
  }
  return <main className="catalog">
    <a className="back" href="#statistics">К статистике</a>
    <h1 id="statistics-heading" tabIndex={-1}>Время</h1>
    <p>История хранится локально в SQLite и сохраняется в IndexedDB этого браузера. Аккаунт не нужен; история не отправляется на сервер. Для другого браузера или устройства используйте резервную копию.</p>
    <p>Заход начинается с первого видимого кадра; выход из читалки или перезагрузка завершает его. Переходы между частями той же книги продолжают заход. Считаются показы, включая повторные, а не подтверждённое прочтение.</p>
    <p>Время учитывается в видимой вкладке с кадром, включая паузу автопереключения, но без открытой словарной подсказки. Если оставить страницу открытой, время продолжит идти. При аварийном закрытии возможна потеря данных после последнего успешного сохранения; контрольное сохранение выполняется каждые 5 секунд.</p>
    <p>Очистка данных сайта удалит историю. Храните резервные копии. Незавершённая запись означает, что завершение захода не успело сохраниться.</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
      <button disabled={busy} onClick={() => void refresh()}>Обновить</button>
      <button disabled={busy} onClick={() => void backup()}>Экспорт SQLite</button>
      <label>Импорт SQLite <input disabled={busy} type="file" accept=".sqlite,.db" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void restore(file) }} /></label>
      <button disabled={busy} onClick={() => { void navigator.storage?.persist?.().then((ok) => setMessage(ok ? 'Постоянное хранение разрешено. Резервные копии всё равно нужны.' : 'Браузер не предоставил постоянное хранение.')).catch((e) => setError(String(e))) }}>Запросить постоянное хранение</button>
    </div>
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">Статистика недоступна: {error}. Существующие данные не удалены.</p>}
    {loading ? <p>Загрузка статистики…</p> : !error && history.sessions.length === 0 ? <p>Заходов пока нет. Откройте главу и начните чтение.</p> : null}
    <ol className="book-list">{history.sessions.map((s) => {
      const visits = history.visits.filter((v) => v.session === s.id)
      const counts = (kind: string) => visits.filter((v) => v.position.kind === kind).length
      return <li key={s.id} style={{ overflowWrap: 'anywhere' }}>
        <h2>{books.find((b) => b.id === s.book)?.title ?? s.book}</h2>
        <p>Начало: {new Date(s.started).toLocaleString('ru-RU')}<br />Последняя активность: {new Date(s.updated).toLocaleString('ru-RU')}<br />Завершение: {s.ended === null ? 'не зафиксировано' : new Date(s.ended).toLocaleString('ru-RU')}</p>
        <p>Время чтения: {duration(s.ms)}</p>
        <p>Кадров показано: {visits.length}. Французский оригинал: {counts('fr')}; произношение: {counts('pron')}; русский перевод: {counts('ru')}.</p>
        <h3>Первый кадр захода</h3>{visits[0] ? position(s.book, visits[0].position) : <p>Нет данных</p>}
        <h3>Последний кадр захода</h3>{visits.length ? position(s.book, visits[visits.length - 1].position) : <p>Нет данных</p>}
      </li>
    })}</ol>
  </main>
}
export default function StatisticsApp() {
  const [hash, setHash] = useState(location.hash)
  const [error, setError] = useState('')
  useEffect(() => {
    const sync = () => setHash(location.hash)
    const failure = (event: Event) => setError(String((event as CustomEvent).detail))
    window.addEventListener('hashchange', sync)
    window.addEventListener('reading-statistics-error', failure)
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('reading-statistics-error', failure) }
  }, [])
  const path = hash.split('?')[0]
  useEffect(() => {
    if (path === '#statistics/words') {
      const suffix = hash.slice(path.length)
      window.location.replace(`${window.location.pathname}${window.location.search}#words${suffix}`)
    }
  }, [hash, path])
  return <>
    <nav aria-label="Разделы приложения" style={{ padding: '0.75rem 1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '1.5rem' }}>
      <a href="#words">Слова</a>
      <a href="#statistics">Статистика</a>
    </nav>
    {error && <p role="alert">Не удалось сохранить статистику: {error}. Чтение доступно; история может быть неполной.</p>}
    {hash === '#statistics' ? <StatisticsPage />
      : hash === '#statistics/time' ? <TimeStatistics />
        : path === '#words' || path === '#statistics/words' ? <WordsStatistics hash={hash} /> : <App />}
  </>
}
