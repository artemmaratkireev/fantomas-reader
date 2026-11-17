import { execFileSync, spawnSync } from 'node:child_process'

const validSha = (value) => /^[a-f0-9]{40}$/i.test(value ?? '')
let sha = process.env.VERCEL_GIT_COMMIT_SHA
if (!validSha(sha)) {
  try {
    sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    sha = ''
  }
}
const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_BUILD_SHA: validSha(sha) ? sha : '' },
})
if (result.error) console.error(result.error)
process.exit(result.status ?? 1)
