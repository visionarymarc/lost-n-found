import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Local emulator required')
const app = initializeApp({ projectId: 'demo-lost-n-found' })
const db = getFirestore(app)
const uid = `directory-trigger-${Date.now()}`
try {
  await db.doc(`users/${uid}`).set({ first_name: 'Directory', last_name: 'Tester', email: 'private@example.test' })
  let shared
  for (let attempt = 0; attempt < 60; attempt++) {
    shared = await db.doc(`public_profiles/${uid}`).get()
    if (shared.exists) break
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  assert.equal(shared?.data()?.displayName, 'Directory Tester')
  assert.deepEqual(Object.keys(shared.data()).sort(), ['displayName', 'photoURL', 'updatedAt'])
  console.log('PASS: deployed emulator trigger publishes a new account to the searchable directory.')
} finally {
  await db.doc(`users/${uid}`).delete()
  await deleteApp(app)
}
