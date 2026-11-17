import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assertFails, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, type Firestore } from 'firebase/firestore'
import { createSavedPostService, savedPostId } from '../lostnfound-website/src/services/savedPosts.ts'

let env: RulesTestEnvironment
const client = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore
const bookmark = (db: Firestore, uid = 'alice', orgId = 'campus', postId = 'found') =>
  doc(db, 'users', uid, 'saved_posts', savedPostId(orgId, postId))
const data = () => ({ organization_id: 'campus', post_id: 'found', saved_at: serverTimestamp() })

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Firestore emulator required')
  env = await initializeTestEnvironment({
    projectId: 'demo-saved-posts',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    for (const orgId of ['campus', 'other-campus']) {
      await setDoc(doc(db, 'organizations', orgId), { organization_name: orgId })
      for (const uid of ['alice', 'bob']) {
        await setDoc(doc(db, 'organizations', orgId, 'organization_members', uid), { user_id: uid, active: true, banned: false })
      }
      await setDoc(doc(db, 'organizations', orgId, 'posts', 'found'), { author_id: 'bob', post_title: 'Private campus item', resolved: false })
    }
  })
})
after(async () => { await env.cleanup() })

test('save persists only references, is idempotent across sessions, and separates communities', async () => {
  const db = client('alice')
  const first = createSavedPostService(db, 'alice')
  await Promise.all([first.save('campus', 'found'), first.save('campus', 'found')])
  const initial = (await getDoc(bookmark(db))).data()!
  assert.deepEqual(Object.keys(initial).sort(), ['organization_id', 'post_id', 'saved_at'])
  assert.ok(initial.saved_at instanceof Timestamp)

  const second = createSavedPostService(client('alice'), 'alice')
  await second.save('campus', 'found')
  assert.equal((await getDoc(bookmark(db))).data()?.saved_at.toMillis(), initial.saved_at.toMillis())
  await second.save('other-campus', 'found')
  assert.equal((await getDocs(collection(db, 'users/alice/saved_posts'))).size, 2)
  assert.notEqual(savedPostId('a:b', 'c'), savedPostId('a', 'b:c'))
  await second.remove(savedPostId('campus', 'found'))
  assert.equal((await getDoc(bookmark(db))).exists(), false)
  assert.equal((await getDocs(collection(db, 'users/alice/saved_posts'))).size, 1)
})

test('saved lists and all writes are private to their owner', async () => {
  await createSavedPostService(client('alice'), 'alice').save('campus', 'found')
  const guest = env.unauthenticatedContext().firestore() as unknown as Firestore
  for (const db of [client('bob'), guest]) {
    await assertFails(getDoc(bookmark(db)))
    await assertFails(getDocs(collection(db, 'users/alice/saved_posts')))
    await assertFails(deleteDoc(bookmark(db)))
    await assertFails(setDoc(doc(db, 'users/alice/saved_posts/forged'), data()))
  }
  assert.equal((await getDocs(collection(client('bob'), 'users/bob/saved_posts'))).empty, true)
  await assertFails(updateDoc(bookmark(client('alice')), { post_id: 'different' }))
})

test('saving requires an existing post and active, non-banned membership', async () => {
  await assertFails(createSavedPostService(client('outsider'), 'outsider').save('campus', 'found'))
  await assertFails(createSavedPostService(client('alice'), 'alice').save('campus', 'missing'))
  for (const membership of [{ active: false }, { active: true, banned: true }]) {
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'organizations/campus/organization_members/alice'), membership)
    })
    await assertFails(createSavedPostService(client('alice'), 'alice').save('campus', 'found'))
  }
})

test('rules reject copied content, invalid references and client-controlled timestamps', async () => {
  const db = client('alice')
  for (const invalid of [
    { ...data(), title: 'Copied private content' },
    { ...data(), saved_at: Timestamp.fromMillis(1) },
    { ...data(), organization_id: '' },
    { ...data(), organization_id: 'campus/posts' },
    { ...data(), post_id: 42 },
    { organization_id: 'campus', post_id: 'found' },
  ]) await assertFails(setDoc(bookmark(db), invalid))
})

test('revoked access never grants post access through bookmarks, but owners can still unsave', async () => {
  const db = client('alice')
  const service = createSavedPostService(db, 'alice')
  await service.save('campus', 'found')
  await env.withSecurityRulesDisabled(async (context) => {
    await deleteDoc(doc(context.firestore(), 'organizations/campus/organization_members/alice'))
  })
  assert.equal((await getDocs(collection(db, 'users/alice/saved_posts'))).size, 1)
  await assertFails(getDoc(doc(db, 'organizations/campus/posts/found')))
  await service.remove(savedPostId('campus', 'found'))
  assert.equal((await getDoc(bookmark(db))).exists(), false)
})

test('deleted posts leave removable references without retaining their content', async () => {
  const db = client('alice')
  const service = createSavedPostService(db, 'alice')
  await service.save('campus', 'found')
  await env.withSecurityRulesDisabled(async (context) => {
    await deleteDoc(doc(context.firestore(), 'organizations/campus/posts/found'))
  })
  assert.equal((await getDoc(doc(db, 'organizations/campus/posts/found'))).exists(), false)
  await service.remove(savedPostId('campus', 'found'))
  assert.equal((await getDocs(collection(db, 'users/alice/saved_posts'))).empty, true)
})
