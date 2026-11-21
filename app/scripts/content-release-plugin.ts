import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'
import type { Plugin } from 'vite'

export function contentRelease(repositoryRoot: string): Plugin {
  const repository = resolve(repositoryRoot)
  const content = resolve(repository, 'content')
  const legacyPublic = resolve(repository, 'app/public')
  const build = resolve(repository, 'build')
  const generated = resolve(build, 'content')
  const virtualId = 'virtual:content-release'
  const resolvedId = String.fromCharCode(0) + virtualId

  function readRelease(directory = generated): Record<string, unknown> {
    const metadata = JSON.parse(readFileSync(resolve(directory, 'content-release.json'), 'utf8')) as Record<string, unknown>
    if (metadata.schemaVersion !== 1 || typeof metadata.librarySha256 !== 'string' || !/^[0-9a-f]{64}$/.test(metadata.librarySha256) || !Array.isArray(metadata.chapters) || !Array.isArray(metadata.vocabulary)) {
      throw new Error('Invalid generated content-release metadata')
    }
    const digest = createHash('sha256').update(readFileSync(resolve(directory, 'library.sqlite'))).digest('hex')
    if (digest !== metadata.librarySha256) throw new Error('Generated library does not match its release metadata')
    return metadata
  }

  function prepare() {
    mkdirSync(build, { recursive: true })
    const staging = mkdtempSync(resolve(build, '.content-build-'))
    try {
      execFileSync(process.env.PYTHON || 'python3', [resolve(repository, 'tools/compile_content.py'), '--content-root', content, '--output-dir', staging], { cwd: repository, stdio: 'inherit' })
      if (existsSync(legacyPublic)) {
        cpSync(legacyPublic, staging, {
          recursive: true,
          filter(source) {
            const name = relative(legacyPublic, source)
            if (name === 'library.sqlite' || name === 'content-release.json') return false
            if (lstatSync(source).isSymbolicLink()) throw new Error('Symlinks are not allowed in public release assets')
            return true
          },
        })
      }
      readRelease(staging)
      rmSync(generated, { recursive: true, force: true })
      renameSync(staging, generated)
    } finally {
      if (existsSync(staging)) rmSync(staging, { recursive: true, force: true })
    }
  }

  return {
    name: 'reader-content-release',
    config(_config, environment) {
      if (environment.isPreview !== true) prepare()
      return { publicDir: generated }
    },
    resolveId(id) {
      if (id === virtualId) return resolvedId
    },
    load(id) {
      if (id !== resolvedId) return
      this.addWatchFile(resolve(content, 'release.json'))
      return `export default ${JSON.stringify(readRelease())}`
    },
    configureServer(server) {
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = (event: string, path: string) => {
        if (!['add', 'change', 'unlink', 'addDir', 'unlinkDir'].includes(event)) return
        const file = resolve(path)
        if (![content, legacyPublic].some((directory) => file === directory || file.startsWith(directory + sep))) return
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => {
          try {
            prepare()
            for (const environment of Object.values(server.environments)) environment.moduleGraph.invalidateAll()
            server.ws.send({ type: 'full-reload' })
          } catch (error) {
            const failure = error instanceof Error ? error : new Error(String(error))
            server.ws.send({ type: 'error', err: { message: failure.message, stack: failure.stack || '' } })
          }
        }, 150)
      }
      server.watcher.add([content, legacyPublic])
      server.watcher.on('all', changed)
      server.httpServer?.once('close', () => {
        if (timer) clearTimeout(timer)
        server.watcher.off('all', changed)
      })
    },
  }
}
