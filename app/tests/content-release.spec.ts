import { expect, test } from '@playwright/test'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import initSqlJs from 'sql.js'

type Release = {
  schemaVersion: number
  librarySha256: string
  releaseFingerprint: string
  chapters: { chapterId: string; partCount: number }[]
  vocabulary: { words: unknown[] }[]
}

test('The served library matches the generated release and its chapter metadata', async ({ request }) => {
  const metadataResponse = await request.get('/content-release.json')
  const databaseResponse = await request.get('/library.sqlite')
  expect(metadataResponse.ok()).toBe(true)
  expect(databaseResponse.ok()).toBe(true)
  const metadata = await metadataResponse.json() as Release
  const bytes = await databaseResponse.body()
  expect(metadata.schemaVersion).toBe(1)
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(metadata.librarySha256)
  const SQL = await initSqlJs({ locateFile: (name) => resolve('node_modules/sql.js/dist', name) })
  const database = new SQL.Database(new Uint8Array(bytes))
  try {
    expect(database.exec('PRAGMA user_version')[0]!.values[0]![0]).toBe(2)
    const actual = database.exec('SELECT id, part_count FROM chapters ORDER BY id')[0]?.values ?? []
    const expected = metadata.chapters.map((chapter) => [chapter.chapterId, chapter.partCount]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))
    expect(actual).toEqual(expected)
    expect(database.exec('SELECT COUNT(*) FROM vocabulary')[0]!.values[0]![0]).toBe(metadata.vocabulary.reduce((sum, part) => sum + part.words.length, 0))
    const statement = database.prepare('SELECT value FROM release_info WHERE key = ?')
    try {
      statement.bind(['releaseFingerprint'])
      expect(statement.step()).toBe(true)
      expect(statement.getAsObject().value).toBe(metadata.releaseFingerprint)
    } finally {
      statement.free()
    }
    expect(database.exec('PRAGMA foreign_key_check')).toEqual([])
  } finally {
    database.close()
  }
})
