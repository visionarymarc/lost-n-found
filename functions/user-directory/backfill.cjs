const { initializeApp } = require('firebase-admin/app')
const { getFirestore, FieldPath } = require('firebase-admin/firestore')
const { ensureDirectoryEntry } = require('./directory.cjs')

async function main() {
  const projectIndex = process.argv.indexOf('--project')
  const projectId = projectIndex >= 0 ? process.argv[projectIndex + 1] : ''
  if (!projectId || projectId.startsWith('--')) throw new Error('Pass --project YOUR_PROJECT_ID. Uses Application Default Credentials; never put credentials in VITE variables.')
  const write = process.argv.includes('--write')
  const app = initializeApp({ projectId })
  const db = getFirestore(app)
  const counts = { scanned: 0, created: 0, preserved: 0, skipped: 0, deleted: 0 }
  let cursor
  while (true) {
    let query = db.collection('users').orderBy(FieldPath.documentId()).limit(100)
    if (cursor) query = query.startAfter(cursor)
    const page = await query.get()
    for (const account of page.docs) {
      counts.scanned++
      if (write) counts[await ensureDirectoryEntry(db, account.id)]++
    }
    if (page.size < 100) break
    cursor = page.docs.at(-1)
  }
  console.log(JSON.stringify({ projectId, mode: write ? 'write' : 'read-only count; pass --write to populate', ...counts }))
  await app.delete()
}

main().catch(error => { console.error(error.message); process.exitCode = 1 })
