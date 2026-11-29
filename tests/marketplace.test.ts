import { before, after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc, collection, getDocs, serverTimestamp,
  type Firestore,
} from 'firebase/firestore'

const projectId = 'demo-marketplace'
const app = initializeApp({ projectId }, 'marketplace-tests')
const admin = getFirestore(app)
let env: RulesTestEnvironment
const now = Timestamp.fromMillis(Date.UTC(2026, 10, 1))
const created = Timestamp.fromMillis(now.toMillis() - 90 * 86400000)
const source = () => admin.doc('organizations/campus/posts/found')
const client = (uid: string) =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore
before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST)
    throw new Error('Firestore emulator required')
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
beforeEach(async () => {
  await env.clearFirestore()
  await admin.doc('organizations/campus').set({ organization_name: 'Campus' })
  for (const uid of ['alice', 'bob']) {
    await admin
      .doc(`organizations/campus/organization_members/${uid}`)
      .set({ user_id: uid, active: true, role: 'USER' })
    await admin
      .doc(`public_profiles/${uid}`)
      .set({ displayName: `${uid} Demo`, photoURL: '' })
  }
  await source().set({
    author_id: 'alice',
    item_type: 'found',
    item_category: 'bags',
    post_title: 'Blue bag',
    post_body: 'A found bag',
    resolved: false,
    creation_date: created,
  })
})
after(async () => {
  await env.cleanup()
  await deleteApp(app)
})

test('rules block client expiration/listing writes and permit only member reads', async () => {
  // Backend outcomes are fixtures here; function behavior is tested in its repo.
  await source().update({ marketplace_expires_at: now, marketplace_state: 'transferred', marketplace_listing_id: 'found', resolved: true })
  await admin.doc('organizations/campus/marketplace/found').set({ author_id: 'alice', source_post_id: 'found', title: 'Blue bag', description: 'Fixture listing', condition: 'good', listing_type: 'donation', status: 'available', created_at: now })
  const listingPath = 'organizations/campus/marketplace/found'
  assert.equal((await getDoc(doc(client('bob'), listingPath))).exists(), true)
  await assertFails(
    setDoc(doc(client('alice'), listingPath), { title: 'spoofed' }),
  )
  await assertFails(
    updateDoc(doc(client('alice'), 'organizations/campus/posts/found'), {
      marketplace_expires_at: created.toDate(),
    }),
  )
  await assertFails(
    updateDoc(doc(client('alice'), 'organizations/campus/posts/found'), {
      resolved: false,
    }),
  )
  await assertFails(getDoc(doc(client('outsider'), listingPath)))
  await admin
    .doc('organizations/campus/organization_members/bob')
    .update({ banned: true })
  await assertFails(getDoc(doc(client('bob'), listingPath)))
  await assertFails(
    getDoc(
      doc(
        env.unauthenticatedContext().firestore() as unknown as Firestore,
        listingPath,
      ),
    ),
  )
})
test('marketplace conversations permit participant messages and reject outsiders', async () => {
  const conversationId = 'marketplace-chat-fixture'
  await admin.doc(`user_messages/${conversationId}`).set({
    messenger_id: 'bob', poster_id: 'alice', organization_id: 'campus',
    marketplace_listing_id: 'found', post_id: 'found', post_title: 'Blue bag',
    messenger_first_name: 'Bob', messenger_last_name: 'Demo', messenger_profile_picture: '',
    poster_first_name: 'Alice', poster_last_name: 'Demo', poster_profile_picture: '', created_at: now,
  })
  const { createMessageService } =
    await import('../lostnfound-website/src/services/messages.ts')
  await createMessageService(client('bob'), 'bob').sendMessage(
    conversationId,
    'Is this still available?',
    'first',
  )
  await assertFails(
    getDoc(doc(client('outsider'), `user_messages/${conversationId}`)),
  )
})
test('clients cannot create posts or assign marketplace eligibility', async () => {
  const ref = doc(client('alice'), 'organizations/campus/posts/fresh')
  await assertFails(setDoc(ref, {
    author_id: 'alice', post_title: 'A new found bag', item_images: [], resolved: false,
  }))
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'organizations/campus/posts/fresh'), {
      author_id: 'alice', post_title: 'A new found bag', resolved: false,
    })
  })
  await assertFails(updateDoc(ref, { marketplace_state: 'eligible' }))
})

test('interest is private, tied to an accessible post generation and removable', async () => {
  const path = source().path + '/interests/bob'
  const fields = { created_at: serverTimestamp(), source_created_at: created.toDate() }
  const bob = doc(client('bob'), path)
  await setDoc(bob, fields)
  assert.ok((await getDoc(doc(client('bob'), path))).exists())
  await assertFails(setDoc(bob, fields))
  await assertFails(getDoc(doc(client('alice'), path)))
  await assertFails(getDocs(collection(client('bob'), source().path + '/interests')))
  await assertFails(deleteDoc(doc(client('alice'), path)))
  await assertFails(setDoc(doc(client('alice'), source().path + '/interests/alice'), fields))
  await assertFails(setDoc(doc(client('outsider'), source().path + '/interests/outsider'), fields))
  await deleteDoc(bob)
  await source().update({ item_type: 'lost' })
  await setDoc(bob, fields)
  await deleteDoc(bob)
  const member = admin.doc('organizations/campus/organization_members/bob')
  await member.update({ suspended_until: Timestamp.fromMillis(Date.now() + 60000) })
  await assertFails(setDoc(bob, fields))
  await member.update({ suspended_until: Timestamp.fromMillis(1) })
  await setDoc(bob, fields)
  await deleteDoc(bob)
  await source().update({ resolved: true })
  await assertFails(setDoc(bob, fields))
  await assertFails(setDoc(doc(client('bob'), 'users/alice/notifications/fake'), { read: false }))
})

test('only active members read aggregate impact; private reports and totals cannot be written by clients', async () => {
  const reportPath = 'organizations/campus/marketplace_reports/found'
  const impactPath = 'organizations/campus/marketplace_stats/impact'
  await admin.doc(reportPath).set({ seller_id: 'alice', notes: 'Private' })
  await admin.doc(impactPath).set({ items_sold: 1 })
  assert.equal((await getDoc(doc(client('bob'), impactPath))).get('items_sold'), 1)
  await assertFails(getDoc(doc(client('bob'), reportPath)))
  await assertFails(setDoc(doc(client('alice'), reportPath), { sale_amount_minor: 100 }))
  await assertFails(setDoc(doc(client('alice'), impactPath), { items_sold: 5 }))
  await assertFails(getDoc(doc(client('outsider'), impactPath)))
  await assertFails(setDoc(doc(client('alice'), 'marketplace_interest_jobs/anything'), { cursor: null }))
})
