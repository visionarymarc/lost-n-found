// Explicit operational command: does not run during deployment or app startup.
const { initializeApp } = require('firebase-admin/app')
const { getFirestore, FieldPath } = require('firebase-admin/firestore')
const { initializeExpiration } = require('./marketplace.cjs')
if (!process.env.GCLOUD_PROJECT)
  throw new Error('Set GCLOUD_PROJECT explicitly before running this backfill.')
initializeApp({ projectId: process.env.GCLOUD_PROJECT })
async function main() {
  const db = getFirestore()
  let cursor,
    count = 0
  while (true) {
    let query = db
      .collectionGroup('posts')
      .orderBy(FieldPath.documentId())
      .limit(100)
    if (cursor) query = query.startAfter(cursor)
    const page = await query.get()
    if (page.empty) break
    for (const post of page.docs) {
      if (
        post.ref.parent.parent?.parent.path === 'organizations' &&
        (await initializeExpiration(db, post.ref))
      )
        count++
    }
    cursor = page.docs.at(-1)
  }
  console.log(`Initialized ${count} found-post expiration records.`)
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
