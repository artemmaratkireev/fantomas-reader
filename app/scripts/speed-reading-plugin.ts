import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

export function speedReading(root: string): Plugin {
  const source = resolve(root, 'content/books/le-pendu-de-londres/chapters/18-sur-un-air-de-whisky.fr.md')
  const asset = 'speed/chapter18.json'
  const payload = () => {
    const markdown = readFileSync(source, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    const body = markdown.replace(/^##[^\n]*\n+/, '')
    if (body === markdown) throw new Error('Missing chapter 18 heading')
    const paragraphs = body.trim().split(/\n\s*\n/).map((p) => p.replace(/\s+/gu, ' ').trim()).filter(Boolean)
    if (!paragraphs.length) throw new Error('Empty speed-reading chapter 18')
    return JSON.stringify(paragraphs)
  }
  return {
    name: 'speed-reading-chapter18',
    buildStart() { this.addWatchFile(source) },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if ((request.url ?? '').split('?')[0] !== `${server.config.base}${asset}`) return next()
        try {
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.setHeader('Cache-Control', 'no-cache')
          response.end(payload())
        } catch (error) { next(error) }
      })
    },
    generateBundle() { this.emitFile({ type: 'asset', fileName: asset, source: payload() }) },
  }
}
