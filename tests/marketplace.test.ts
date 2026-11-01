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
  type Firestore,
} from 'firebase/firestore'
import {
  HOLDING_DAYS,
  initializeExpiration,
  notifyExpiredPost,
  processExpirations,
  transferFoundPost,
  closeListing,
  startMarketplaceChat,
} from '../functions/marketplace/marketplace.cjs'

const projectId = 'demo-marketplace'
const app = initializeApp({ projectId }, 'marketplace-tests')
const admin = getFirestore(app)
let env: RulesTestEnvironment
const now = Timestamp.fromMillis(Date.UTC(2026, 10, 1))
const created = Timestamp.fromMillis(now.toMillis() - 90 * 86400000)
const source = () => admin.doc('organizations/campus/posts/found')
const input = {
  organizationId: 'campus',
  postId: 'found',
  title: 'Blue bag',
  description: 'Unclaimed blue bag, light wear.',
  condition: 'good',
  listing_type: 'donation',
}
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

test('90-day expiration is server-assigned and repeat events do not extend it', async () => {
  assert.equal(HOLDING_DAYS, 90)
  await initializeExpiration(admin, source())
  assert.equal(
    (await source().get()).get('marketplace_expires_at').toMillis(),
    now.toMillis(),
  )
  assert.equal(await initializeExpiration(admin, source()), false)
  await source().update({ resolved: true })
  await initializeExpiration(admin, source())
  assert.equal((await source().get()).get('marketplace_state'), 'paused')
  await source().update({ resolved: false })
  await initializeExpiration(admin, source())
  assert.equal(
    (await source().get()).get('marketplace_expires_at').toMillis(),
    now.toMillis(),
  )
})
test('scheduler creates exactly one notification, including concurrent retries', async () => {
  await initializeExpiration(admin, source())
  assert.equal(
    await notifyExpiredPost(
      admin,
      source(),
      Timestamp.fromMillis(now.toMillis() - 1),
    ),
    false,
  )
  await Promise.all([
    notifyExpiredPost(admin, source(), now),
    notifyExpiredPost(admin, source(), now),
  ])
  const notifications = await admin
    .collection('users/alice/notifications')
    .get()
  assert.equal(notifications.size, 1)
  assert.equal(notifications.docs[0].get('type'), 'marketplace_eligible')
  assert.equal((await source().get()).get('resolved'), false)
  assert.equal(
    (await admin.collection('organizations/campus/marketplace').get()).size,
    0,
  )
  assert.equal(await processExpirations(admin, now), 0)
})
test('scheduler skips resolved posts and lost or identification posts never get expiration', async () => {
  await initializeExpiration(admin, source())
  await source().update({ resolved: true })
  assert.equal(await processExpirations(admin, now), 1)
  assert.equal(
    (await admin.collection('users/alice/notifications').get()).size,
    0,
  )
  for (const changes of [
    { item_type: 'lost' },
    { item_category: 'identification' },
  ]) {
    const ref = admin.collection('organizations/campus/posts').doc()
    await ref.set({
      ...(await source().get()).data(),
      marketplace_expires_at: null,
      resolved: false,
      ...changes,
    })
    assert.equal(await initializeExpiration(admin, ref), false)
  }
})
test('transfer is atomic, idempotent and preserves source history', async () => {
  await initializeExpiration(admin, source())
  const results = await Promise.all([
    transferFoundPost(admin, 'alice', input, now),
    transferFoundPost(admin, 'alice', input, now),
  ])
  assert.equal(results[0].listingId, 'found')
  assert.equal(results[1].listingId, 'found')
  const listings = await admin
    .collection('organizations/campus/marketplace')
    .get()
  assert.equal(listings.size, 1)
  assert.equal(listings.docs[0].get('listing_type'), 'donation')
  assert.equal(listings.docs[0].get('source_post_id'), 'found')
  assert.equal((await source().get()).get('resolved'), true)
  assert.equal((await source().get()).get('marketplace_state'), 'transferred')
  assert.equal(await initializeExpiration(admin, source()), false)
})
test('transfer rejects early, unauthenticated, wrong-author, banned and resolved requests', async () => {
  await initializeExpiration(admin, source())
  await assert.rejects(
    transferFoundPost(
      admin,
      'alice',
      input,
      Timestamp.fromMillis(now.toMillis() - 1),
    ),
    /not eligible/,
  )
  await assert.rejects(
    transferFoundPost(admin, undefined, input, now),
    /Sign in/,
  )
  await assert.rejects(
    transferFoundPost(admin, 'bob', input, now),
    /Only the author/,
  )
  await admin
    .doc('organizations/campus/organization_members/alice')
    .update({ banned: true })
  await assert.rejects(
    transferFoundPost(admin, 'alice', input, now),
    /Only the author/,
  )
  await admin
    .doc('organizations/campus/organization_members/alice')
    .update({ banned: false })
  await source().update({ resolved: true })
  await assert.rejects(
    transferFoundPost(admin, 'alice', input, now),
    /not eligible/,
  )
})
test('transfer validates content and never converts lost or identification posts', async () => {
  await initializeExpiration(admin, source())
  for (const fields of [
    { title: ' ' },
    { description: 'x'.repeat(2001) },
    { condition: 'perfect' },
    { listing_type: 'auction' },
  ])
    await assert.rejects(
      transferFoundPost(admin, 'alice', { ...input, ...fields }, now),
    )
  await source().update({ item_type: 'lost' })
  await assert.rejects(
    transferFoundPost(admin, 'alice', input, now),
    /not eligible/,
  )
  await source().update({
    item_type: 'found',
    item_category: 'identification',
  })
  await assert.rejects(
    transferFoundPost(admin, 'alice', input, now),
    /not eligible/,
  )
})
test('rules block client expiration/listing writes and permit only member reads', async () => {
  await initializeExpiration(admin, source())
  await transferFoundPost(admin, 'alice', input, now)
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
test('marketplace chat is deduplicated, carries shared profiles and permits participant messages', async () => {
  await initializeExpiration(admin, source())
  await transferFoundPost(admin, 'alice', input, now)
  const chatInput = { organizationId: 'campus', listingId: 'found' }
  const [a, b] = await Promise.all([
    startMarketplaceChat(admin, 'bob', chatInput),
    startMarketplaceChat(admin, 'bob', chatInput),
  ])
  assert.equal(a.conversationId, b.conversationId)
  const chat = (
    await admin.doc(`user_messages/${a.conversationId}`).get()
  ).data()!
  assert.equal(chat.messenger_first_name, 'bob Demo')
  assert.equal(chat.poster_first_name, 'alice Demo')
  assert.equal(chat.marketplace_listing_id, 'found')
  const { createMessageService } =
    await import('../lostnfound-website/src/services/messages.ts')
  await createMessageService(client('bob'), 'bob').sendMessage(
    a.conversationId,
    'Is this still available?',
    'first',
  )
  await assertFails(
    getDoc(doc(client('outsider'), `user_messages/${a.conversationId}`)),
  )
  await assert.rejects(
    startMarketplaceChat(admin, 'alice', chatInput),
    /own listing/,
  )
  await assert.rejects(
    startMarketplaceChat(admin, 'outsider', chatInput),
    /memberships/,
  )
})
test('only author can close; closed listings block new chats and cannot reopen', async () => {
  await initializeExpiration(admin, source())
  await transferFoundPost(admin, 'alice', input, now)
  const close = {
    organizationId: 'campus',
    listingId: 'found',
    status: 'completed',
  }
  await assert.rejects(
    closeListing(admin, 'bob', close),
    /Only the listing author/,
  )
  await closeListing(admin, 'alice', close)
  await closeListing(admin, 'alice', close)
  await assert.rejects(
    closeListing(admin, 'alice', { ...close, status: 'available' }),
    /Choose/,
  )
  await assert.rejects(
    startMarketplaceChat(admin, 'bob', close),
    /no longer available/,
  )
  assert.equal((await source().get()).get('resolved'), true)
})

test('current post writer accepts bounded identity fields but cannot assign its own eligibility', async () => {
  const { createPostService } = await import('../lostnfound-website/src/services/posts.ts')
  await createPostService(client('alice'), 'alice').createPost('campus', {
    title: 'A new found bag', description: 'Found by the library desk.', category: 'bags', type: 'found',
    location: 'Library', occurredAt: new Date('2026-01-01'),
  }, 'fresh', 'Alice Demo', '')
  const saved = await getDoc(doc(client('alice'), 'organizations/campus/posts/fresh'))
  assert.equal(saved.data()?.first_name, 'Alice')
  assert.equal(saved.data()?.marketplace_expires_at, undefined)
  await assertFails(updateDoc(doc(client('alice'), 'organizations/campus/posts/fresh'), { marketplace_state: 'eligible' }))
})
