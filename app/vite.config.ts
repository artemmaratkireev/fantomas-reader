import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contentRelease } from './scripts/content-release-plugin.ts'
import { speedReading } from './scripts/speed-reading-plugin.ts'

type Manifest = {
  id: string; title: string; authors: string[]; originalLanguage: string
  chapters: { id: string; number: number; texts: Record<string, string> }[]
}
const root = fileURLToPath(new URL('../content/', import.meta.url))
function localFile(base: string, path: string) {
  if (!path || isAbsolute(path) || path.includes('\\') || path.split('/').includes('..') || path.includes(':')) throw new Error(`Invalid local path: ${path}`)
  const target = realpathSync(resolve(base, path))
  const rel = relative(realpathSync(base), target)
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error(`Path escapes library: ${path}`)
  return target
}
function tableOfContents(): Plugin {
  const virtualId = 'virtual:library-toc'
  const resolvedId = '\0' + virtualId
  return {
    name: 'library-table-of-contents',
    resolveId(id) { if (id === virtualId) return resolvedId },
    load(id) {
      if (id !== resolvedId) return
      const catalogPath = localFile(root, 'catalog.json')
      this.addWatchFile(catalogPath)
      const catalog = JSON.parse(readFileSync(catalogPath, 'utf8')) as { books: { id: string; manifest: string }[] }
      const ids = new Set<string>()
      const books = catalog.books.map((entry) => {
        const manifestPath = localFile(root, entry.manifest)
        this.addWatchFile(manifestPath)
        const book = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest
        if (book.id !== entry.id || ids.has(book.id)) throw new Error(`Invalid book ID: ${entry.id}`)
        ids.add(book.id)
        return {
          id: book.id, title: book.title, authors: book.authors,
          chapters: book.chapters.map((chapter, index) => {
            if (chapter.number !== index + 1 || ids.has(chapter.id)) throw new Error(`Invalid chapter: ${chapter.id}`)
            ids.add(chapter.id)
            const path = localFile(dirname(manifestPath), chapter.texts[book.originalLanguage])
            this.addWatchFile(path)
            const markdown = readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
            let fenced = false
            let fenceCharacter = ''
            let fenceLength = 0
            let title = ''
            for (const line of markdown.split(/\r?\n/)) {
              const fence = line.match(/^ {0,3}(`{3,}|~{3,})/)
              if (fence) {
                if (!fenced) { fenced = true; fenceCharacter = fence[1][0]; fenceLength = fence[1].length }
                else if (fence[1][0] === fenceCharacter && fence[1].length >= fenceLength && line.trim() === fence[1]) fenced = false
                continue
              }
              if (fenced) continue
              const heading = line.match(/^ {0,3}#{1,6}[\t ]+(.+?)\s*$/)
              if (heading) { title = heading[1].replace(/[\t ]+#+[\t ]*$/, '').trim(); break }
            }
            if (!title) throw new Error(`Missing heading: ${path}`)
            return { id: chapter.id, number: chapter.number, title }
          }),
        }
      })
      return `export default ${JSON.stringify(books)}`
    },
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (/\.(md|png)$/i.test(output.fileName)) throw new Error(`Unexpected library asset: ${output.fileName}`)
        if (output.type === 'chunk' && Object.keys(output.modules).some((id) => /\.(md|png)(\?|$)/i.test(id))) throw new Error('Chapter text or illustration imported into browser bundle')
      }
    },
  }
}
export default defineConfig({ plugins: [react(), contentRelease(resolve(root, '..')), tableOfContents(), speedReading(resolve(root, '..'))] })
