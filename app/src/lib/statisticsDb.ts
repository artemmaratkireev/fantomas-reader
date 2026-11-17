import initSqlJs, { type Database } from 'sql.js'
import wasm from 'sql.js/dist/sql-wasm.wasm?url'

export type FrameKind = 'fr' | 'pron' | 'ru'
export type Position = { chapter: string; part: number; fragment: number; kind: FrameKind; excerpt: string }
export type Visit = { id: string; session: string; sequence: number; shown: number; ms: number; position: Position }
export type ReadingSession = { id: string; book: string; started: number; updated: number; ended: number | null; ms: number }
export type History = { sessions: ReadingSession[]; visits: Visit[] }
const SQL = initSqlJs({ locateFile: () => wasm })
const SCHEMA = `
CREATE TABLE IF NOT EXISTS reading_sessions (
 id TEXT PRIMARY KEY, book TEXT NOT NULL, started INTEGER NOT NULL,
 updated INTEGER NOT NULL, ended INTEGER, ms REAL NOT NULL CHECK(ms >= 0)
);
CREATE TABLE IF NOT EXISTS reading_frame_views (
 id TEXT PRIMARY KEY, session TEXT NOT NULL REFERENCES reading_sessions(id),
 sequence INTEGER NOT NULL, shown INTEGER NOT NULL, ms REAL NOT NULL CHECK(ms >= 0),
 position TEXT NOT NULL, UNIQUE(session, sequence)
);
CREATE INDEX IF NOT EXISTS frame_session ON reading_frame_views(session, sequence);
PRAGMA user_version=1;`
let connection: Promise<IDBDatabase> | undefined
function openStorage() {
  if (!connection) connection = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('fantomas-reader-statistics', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('files')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Закройте другие вкладки для обновления хранилища.'))
  }).catch((error) => { connection = undefined; throw error })
  return connection
}
async function bytes(): Promise<Uint8Array | undefined> {
  const storage = await openStorage()
  return new Promise((resolve, reject) => {
    const tx = storage.transaction('files', 'readonly')
    const request = tx.objectStore('files').get('statistics.sqlite')
    tx.oncomplete = () => resolve(request.result as Uint8Array | undefined)
    tx.onabort = () => reject(tx.error)
    tx.onerror = () => reject(tx.error)
  })
}
async function persist(data: Uint8Array) {
  const storage = await openStorage()
  await new Promise<void>((resolve, reject) => {
    const tx = storage.transaction('files', 'readwrite')
    tx.objectStore('files').put(data, 'statistics.sqlite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    tx.onerror = () => reject(tx.error)
  })
}
async function access<T>(write: boolean, operation: (db: Database) => T): Promise<T> {
  if (!navigator.locks) throw new Error('Для безопасного хранения статистики нужен браузер с Web Locks и HTTPS.')
  return navigator.locks.request('fantomas-reader-statistics-v1', async () => {
    const runtime = await SQL
    const data = await bytes()
    const db = data ? new runtime.Database(data) : new runtime.Database()
    try {
      if (!data) db.run(SCHEMA)
      if (Number(db.exec('PRAGMA user_version')[0]?.values[0]?.[0]) !== 1) throw new Error('Неподдерживаемая версия базы статистики.')
      const result = operation(db)
      if (write) await persist(db.export())
      return result
    } finally { db.close() }
  })
}
function upsert(db: Database, session: ReadingSession, visits: Visit[]) {
  db.run(`INSERT INTO reading_sessions VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET updated=MAX(updated,excluded.updated),
    ended=COALESCE(excluded.ended,ended), ms=MAX(ms,excluded.ms)`,
    [session.id, session.book, session.started, session.updated, session.ended, session.ms])
  for (const v of visits) db.run(`INSERT INTO reading_frame_views VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET ms=MAX(ms,excluded.ms)`,
    [v.id, v.session, v.sequence, v.shown, v.ms, JSON.stringify(v.position)])
}
export function saveSession(session: ReadingSession, visits: Visit[]) {
  return access(true, (db) => upsert(db, session, visits))
}
function read(db: Database): History {
  const sessions = (db.exec('SELECT id,book,started,updated,ended,ms FROM reading_sessions ORDER BY started DESC')[0]?.values ?? []).map((r) => ({
    id: String(r[0]), book: String(r[1]), started: Number(r[2]), updated: Number(r[3]), ended: r[4] === null ? null : Number(r[4]), ms: Number(r[5]),
  }))
  const visits = (db.exec('SELECT id,session,sequence,shown,ms,position FROM reading_frame_views ORDER BY sequence')[0]?.values ?? []).map((r) => ({
    id: String(r[0]), session: String(r[1]), sequence: Number(r[2]), shown: Number(r[3]), ms: Number(r[4]), position: JSON.parse(String(r[5])) as Position,
  }))
  for (const s of sessions) if (![s.started,s.updated,s.ms].every((n) => Number.isFinite(n) && n >= 0) || (s.ended !== null && (!Number.isFinite(s.ended) || s.ended < s.started))) throw new Error('Некорректная запись захода.')
  const ids = new Set(sessions.map((s) => s.id))
  for (const v of visits) {
    const p = v.position
    if (!ids.has(v.session) || !p || typeof p.chapter !== 'string' || typeof p.excerpt !== 'string' || !['fr','pron','ru'].includes(p.kind) || ![p.part,p.fragment,v.sequence].every((n) => Number.isInteger(n) && n > 0) || ![v.shown,v.ms].every((n) => Number.isFinite(n) && n >= 0)) throw new Error('Некорректная запись кадра.')
  }
  return { sessions, visits }
}
export function readHistory() { return access(false, read) }
export function exportHistory() { return access(false, (db) => db.export()) }
export async function importHistory(data: Uint8Array) {
  if (data.byteLength > 20 * 1024 * 1024) throw new Error('Максимальный размер резервной копии — 20 МиБ.')
  const runtime = await SQL
  const backup = new runtime.Database(data)
  let history: History
  try {
    if (Number(backup.exec('PRAGMA user_version')[0]?.values[0]?.[0]) !== 1 || backup.exec('PRAGMA integrity_check')[0]?.values[0]?.[0] !== 'ok') throw new Error('Неверный формат резервной копии.')
    for (const table of ['reading_sessions', 'reading_frame_views']) {
      const statement = backup.prepare("SELECT type FROM sqlite_master WHERE name=?")
      try { statement.bind([table]); if (!statement.step() || statement.get()[0] !== 'table') throw new Error('В копии отсутствуют таблицы статистики.') } finally { statement.free() }
    }
    history = read(backup)
  } finally { backup.close() }
  await access(true, (db) => {
    db.run('BEGIN')
    try {
      for (const session of history.sessions) upsert(db, session, history.visits.filter((v) => v.session === session.id))
      db.run('COMMIT')
    } catch (error) { db.run('ROLLBACK'); throw error }
  })
}
