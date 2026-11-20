import { expect, test } from '@playwright/test'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { contentRelease } from '../scripts/content-release-plugin.ts'

type Hooks = {
  config(config: object, environment: { isPreview: boolean }): { publicDir: string }
  resolveId(id: string): string
  load(this: object, id: string): string | undefined
}

test('Release preparation ignores the legacy DB, preserves static files, and fails closed', () => {
  const repository = mkdtempSync(resolve(tmpdir(), 'reader-release-plugin-'))
  try {
    mkdirSync(resolve(repository, 'tools'), { recursive: true })
    mkdirSync(resolve(repository, 'content'))
    mkdirSync(resolve(repository, 'app/public'), { recursive: true })
    writeFileSync(resolve(repository, 'content/release.json'), '{"schemaVersion":1,"packages":[]}')
    writeFileSync(resolve(repository, 'app/public/library.sqlite'), 'legacy database')
    writeFileSync(resolve(repository, 'app/public/asset.txt'), 'static asset')
    // A compiler-protocol fixture: the real SQLite is checked in content-release.spec.ts.
    writeFileSync(resolve(repository, 'tools/compile_content.py'), `import hashlib, json, pathlib, sys
repo = pathlib.Path(__file__).resolve().parents[1]
if (repo / 'fail').exists(): sys.exit(1)
output = pathlib.Path(sys.argv[sys.argv.index('--output-dir') + 1])
output.mkdir(parents=True, exist_ok=True)
data = b'generated database protocol fixture'
(output / 'library.sqlite').write_bytes(data)
(output / 'content-release.json').write_text(json.dumps({'schemaVersion': 1, 'librarySha256': hashlib.sha256(data).hexdigest(), 'chapters': [], 'vocabulary': [], 'releaseFingerprint': 'a'*64, 'manifestSha256': 'b'*64, 'packages': []}))
`)
    const hooks = contentRelease(repository) as unknown as Hooks
    const result = hooks.config({}, { isPreview: false })
    expect(readFileSync(resolve(result.publicDir, 'library.sqlite'), 'utf8')).toBe('generated database protocol fixture')
    expect(readFileSync(resolve(result.publicDir, 'asset.txt'), 'utf8')).toBe('static asset')
    expect(readFileSync(resolve(repository, 'app/public/library.sqlite'), 'utf8')).toBe('legacy database')
    const id = hooks.resolveId('virtual:content-release')
    const context = { addWatchFile() {} }
    expect(hooks.load.call(context, id)).toMatch(/^export default /)
    writeFileSync(resolve(repository, 'fail'), '1')
    expect(() => hooks.config({}, { isPreview: false })).toThrow()
    expect(readFileSync(resolve(result.publicDir, 'library.sqlite'), 'utf8')).toBe('generated database protocol fixture')
    expect(hooks.config({}, { isPreview: true }).publicDir).toBe(result.publicDir)
    writeFileSync(resolve(result.publicDir, 'library.sqlite'), 'corrupted')
    expect(() => hooks.load.call(context, id)).toThrow('does not match')
  } finally {
    rmSync(repository, { recursive: true, force: true })
  }
})
