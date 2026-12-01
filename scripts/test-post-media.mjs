import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { resolve, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const backend = resolve(process.env.POST_FUNCTIONS_ROOT || resolve(root, '../lostnfound-cloudfunctions'))
if (!existsSync(resolve(backend, 'functions/organizations/postAccess.js'))) {
  throw new Error('Set POST_FUNCTIONS_ROOT to the backend checkout containing the post-media functions.')
}
const configPath = resolve(root, `.firebase-post-media-${process.pid}.json`)
const config = JSON.parse(readFileSync(resolve(root, 'firebase.json'), 'utf8'))
config.functions = [{ source: relative(root, resolve(backend, 'functions')), codebase: 'default' }]
writeFileSync(configPath, JSON.stringify(config))
const backendTest = resolve(backend, 'functions/tests/post-media-flow.mjs')
// Paths are passed to the shell by emulators:exec; quote them as shell literals.
const quote = (value) => `'${value.replaceAll("'", "'\\''")}'`
const browserSpecs = process.argv.includes('--all-browser') ? '' :
  'tests/browser/post-media.spec.ts tests/browser/saved-posts.spec.ts tests/browser/sprint5-marketplace.spec.ts'
const command = `node ${quote(backendTest)} && node --test tests/post-media.storage.mjs && npm run seed:emulators && npx playwright test ${browserSpecs}`
const child = spawn(process.execPath, [resolve(root, 'node_modules/firebase-tools/lib/bin/firebase.js'),
  'emulators:exec', '--config', configPath, '--project', 'demo-lost-n-found',
  '--only', 'auth,firestore,functions,storage', command,
], { cwd: root, stdio: 'inherit', env: { ...process.env,
  SPRINT5_FULL_STACK: '1',
  POST_MEDIA_BUCKET: 'demo-lost-n-found.appspot.com',
  FIREBASE_CONFIG: JSON.stringify({ projectId: 'demo-lost-n-found', storageBucket: 'demo-lost-n-found.appspot.com' }),
} })
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
child.on('exit', (code) => { unlinkSync(configPath); process.exitCode = code ?? 1 })
child.on('error', (error) => { unlinkSync(configPath); console.error(error); process.exitCode = 1 })
