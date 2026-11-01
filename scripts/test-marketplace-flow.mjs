import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { processExpirations } from '../functions/marketplace/marketplace.cjs'

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Local Auth and Firestore emulators required')
const projectId = 'demo-lost-n-found'
const app = initializeApp({ projectId }, 'marketplace-flow')
const db = getFirestore(app)
const run = Date.now()
const orgId = `market-test-${run}`
async function account(name) {
  const response = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${name}-${run}@example.test`, password: 'LocalDemo123!', returnSecureToken: true }),
  })
  assert.equal(response.ok, true)
  return response.json()
}
async function call(name, data, token) {
  const response = await fetch(`http://127.0.0.1:5001/${projectId}/us-central1/${name}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ data }),
  })
  const body = await response.json()
  return { ok: response.ok, ...body }
}
try {
  const seller = await account('market-seller'), buyer = await account('market-buyer')
  await db.doc(`organizations/${orgId}`).set({ organization_name: 'Marketplace Test Campus' })
  for (const person of [seller, buyer]) {
    await db.doc(`organizations/${orgId}/organization_members/${person.localId}`).set({ user_id: person.localId, active: true, role: 'USER' })
    await db.doc(`public_profiles/${person.localId}`).set({ displayName: person === seller ? 'Seller Demo' : 'Buyer Demo', photoURL: '' })
  }
  const ref = db.doc(`organizations/${orgId}/posts/expired-found`)
  await ref.set({ author_id: seller.localId, post_title: 'Emulator backpack', post_body: 'A fictional found bag', item_type: 'found', item_category: 'bags', item_location: 'Library', creation_date: Timestamp.fromMillis(Date.now() - 91 * 86400000), resolved: false })
  let post
  for (let attempt = 0; attempt < 60; attempt++) {
    post = await ref.get()
    if (post.get('marketplace_expires_at')) break
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  assert.ok(post.get('marketplace_expires_at'), 'Firestore trigger must assign expiration')
  assert.equal(post.get('marketplace_expires_at').toMillis() - post.get('creation_date').toMillis(), 90 * 86400000)
  await processExpirations(db)
  assert.equal((await db.collection(`users/${seller.localId}/notifications`).get()).size, 1)
  const input = { organizationId: orgId, postId: ref.id, title: 'Emulator backpack', description: 'Light wear. Price agreed in chat.', condition: 'fair', listing_type: 'sale' }
  assert.equal((await call('transferFoundPost', input)).error.status, 'UNAUTHENTICATED')
  const transfer = await call('transferFoundPost', input, seller.idToken)
  assert.equal(transfer.ok, true, JSON.stringify(transfer))
  const listingId = transfer.result.listingId
  assert.equal((await ref.get()).get('resolved'), true)
  const chat = await call('startMarketplaceChat', { organizationId: orgId, listingId }, buyer.idToken)
  assert.equal(chat.ok, true, JSON.stringify(chat))
  assert.equal((await db.doc(`user_messages/${chat.result.conversationId}`).get()).get('messenger_first_name'), 'Buyer Demo')
  const closed = await call('closeMarketplaceListing', { organizationId: orgId, listingId, status: 'completed' }, seller.idToken)
  assert.equal(closed.ok, true, JSON.stringify(closed))
  assert.equal((await call('startMarketplaceChat', { organizationId: orgId, listingId }, buyer.idToken)).error.status, 'FAILED_PRECONDITION')
  console.log('PASS: real emulator trigger → 90-day expiration → notification → authenticated transfer → chat → completion.')
} finally { await deleteApp(app) }
