import initSqlJs, { type Database } from 'sql.js'
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url'

export interface ChapterMeta {
  id: string
  bookId: string
  bookTitle: string
  chapterNumber: number
  titleFr: string
  titleRu: string
  partCount: number
}

export interface FragmentRow {
  index: number
  original: string
  pronunciation: string
  translation: string
  explanation: string
  sceneBreakBefore: boolean
}

export interface PartData {
  partNumber: number
  connectionNotes: string[]
  fragments: FragmentRow[]
}

export interface GlossaryEntry {
  pronunciation: string
  meaning: string
}

let dbPromise: Promise<Database> | null = null

async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const base = import.meta.env.BASE_URL || '/'
      const dbUrl = `${base.endsWith('/') ? base : `${base}/`}library.sqlite`
      const [SQL, response] = await Promise.all([
        initSqlJs({ locateFile: () => sqlWasmUrl }),
        fetch(dbUrl),
      ])
      if (!response.ok) {
        throw new Error(`Не удалось загрузить базу данных (${response.status})`)
      }
      const buffer = await response.arrayBuffer()
      return new SQL.Database(new Uint8Array(buffer))
    })().catch((err) => {
      dbPromise = null
      throw err
    })
  }
  return dbPromise
}

export function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/\u2019/g, "'")
}

export async function getAvailableChapterIds(bookId: string): Promise<string[]> {
  const db = await getDb()
  const stmt = db.prepare('SELECT id FROM chapters WHERE book_id = ? ORDER BY chapter_number ASC')
  stmt.bind([bookId])
  const ids: string[] = []
  try {
    while (stmt.step()) {
      const row = stmt.getAsObject() as { id: string }
      ids.push(row.id)
    }
  } finally {
    stmt.free()
  }
  return ids
}

export async function getChapterMeta(bookId: string, chapterId: string): Promise<ChapterMeta | null> {
  const db = await getDb()
  const stmt = db.prepare(
    `SELECT c.id, c.book_id, b.title AS book_title, c.chapter_number, c.title_fr, c.title_ru, c.part_count
     FROM chapters c
     JOIN books b ON b.id = c.book_id
     WHERE c.book_id = ? AND c.id = ?`,
  )
  stmt.bind([bookId, chapterId])
  try {
    if (!stmt.step()) return null
    const row = stmt.getAsObject() as {
      id: string
      book_id: string
      book_title: string
      chapter_number: number
      title_fr: string
      title_ru: string
      part_count: number
    }
    return {
      id: row.id,
      bookId: row.book_id,
      bookTitle: row.book_title,
      chapterNumber: Number(row.chapter_number),
      titleFr: row.title_fr,
      titleRu: row.title_ru,
      partCount: Number(row.part_count),
    }
  } finally {
    stmt.free()
  }
}

export async function getPartData(chapterId: string, partNumber: number): Promise<PartData | null> {
  const db = await getDb()
  const partStmt = db.prepare(
    'SELECT connection_notes_json FROM parts WHERE chapter_id = ? AND part_number = ?',
  )
  partStmt.bind([chapterId, partNumber])
  let connectionNotes: string[] = []
  try {
    if (!partStmt.step()) return null
    const row = partStmt.getAsObject() as { connection_notes_json: string }
    connectionNotes = JSON.parse(row.connection_notes_json) as string[]
  } finally {
    partStmt.free()
  }

  const fragStmt = db.prepare(
    `SELECT fragment_index, original, pronunciation, translation, explanation, scene_break_before
     FROM fragments
     WHERE chapter_id = ? AND part_number = ?
     ORDER BY fragment_index ASC`,
  )
  fragStmt.bind([chapterId, partNumber])
  const fragments: FragmentRow[] = []
  try {
    while (fragStmt.step()) {
      const row = fragStmt.getAsObject() as {
        fragment_index: number
        original: string
        pronunciation: string
        translation: string
        explanation: string
        scene_break_before: number
      }
      fragments.push({
        index: Number(row.fragment_index),
        original: row.original,
        pronunciation: row.pronunciation,
        translation: row.translation,
        explanation: row.explanation,
        sceneBreakBefore: Number(row.scene_break_before) === 1,
      })
    }
  } finally {
    fragStmt.free()
  }

  return { partNumber, connectionNotes, fragments }
}

export async function lookupGlossaryToken(chapterId: string, rawToken: string, partNumber?: number): Promise<GlossaryEntry | null> {
  const db = await getDb()
  const key = normalizeToken(rawToken)
  const stmt = db.prepare(
    `SELECT pronunciation, meaning FROM (
       SELECT pronunciation, meaning, 0 AS priority FROM part_glossary
       WHERE chapter_id = ? AND part_number = ? AND token = ?
       UNION ALL
       SELECT pronunciation, meaning, 1 AS priority FROM glossary
       WHERE chapter_id = ? AND token = ?
     ) ORDER BY priority LIMIT 1`,
  )
  stmt.bind([chapterId, partNumber ?? -1, key, chapterId, key])
  try {
    if (!stmt.step()) return null
    const row = stmt.getAsObject() as { pronunciation: string; meaning: string }
    return {
      pronunciation: row.pronunciation,
      meaning: row.meaning,
    }
  } finally {
    stmt.free()
  }
}
