import { before, after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getDoc, doc, type Firestore } from 'firebase/firestore'
import { ensureDirectoryEntry } from '../functions/user-directory/directory.cjs'
import { loadSearchData, filterSearchResults } from '../lostnfound-website/src/services/search.ts'

let env: RulesTestEnvironment
const projectId = 'demo-user-directory'
const app = initializeApp({ projectId }, 'directory-tests')
const admin = getFirestore(app)

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Local emulator required')
  env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
beforeEach(async () => { await env.clearFirestore() })
after(async () => { await env.cleanup(); await deleteApp(app) })

test('an account is searchable without saving a profile, and private fields stay private', async () => {
  await admin.doc('users/new-member').set({ first_name: 'Zoë', last_name: 'Explorer', email: 'private@example.test', restricted: true })
  assert.equal(await ensureDirectoryEntry(admin, 'new-member'), 'created')
  const shared = (await admin.doc('public_profiles/new-member').get()).data()!
  assert.deepEqual(Object.keys(shared).sort(), ['displayName', 'photoURL', 'updatedAt'])
  assert.equal(shared.displayName, 'Zoë Explorer')
  const client = env.authenticatedContext('alice').firestore() as unknown as Firestore
  const results = await loadSearchData(client, 'alice')
  assert.equal(filterSearchResults(results, 'ZOE explorer').users[0]?.id, 'new-member')
  await assertFails(getDoc(doc(client, 'users/new-member')))
  const anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore
  await assertFails(getDoc(doc(anonymous, 'public_profiles/new-member')))
})

test('directory retries preserve edited names and photos and do not resurrect deleted users', async () => {
  await admin.doc('users/member').set({ first_name: 'Original', last_name: 'Name' })
  await admin.doc('public_profiles/member').set({ displayName: 'Chosen name', photoURL: 'data:image/png;base64,aGVsbG8=' })
  await Promise.all([ensureDirectoryEntry(admin, 'member'), ensureDirectoryEntry(admin, 'member')])
  assert.equal((await admin.doc('public_profiles/member').get()).data()?.displayName, 'Chosen name')
  assert.equal((await admin.doc('public_profiles/member').get()).data()?.photoURL, 'data:image/png;base64,aGVsbG8=')
  await admin.doc('users/member').delete()
  await ensureDirectoryEntry(admin, 'member')
  await ensureDirectoryEntry(admin, 'member')
  assert.equal((await admin.doc('public_profiles/member').get()).exists, false)
  await admin.doc('users/no-name').set({ email: 'private@example.test' })
  assert.equal(await ensureDirectoryEntry(admin, 'no-name'), 'skipped')
})

test('a denied community query does not discard successful people results', async () => {
  await admin.doc('users/member').set({ first_name: 'Visible', last_name: 'Person' })
  await ensureDirectoryEntry(admin, 'member')
  const client = env.authenticatedContext('alice').firestore() as unknown as Firestore
  const result = await loadSearchData(client, 'another-user')
  assert.equal(result.users[0]?.displayName, 'Visible Person')
  assert.ok(result.communityError)
  assert.deepEqual(result.posts, [])
})
