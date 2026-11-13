// Local UI/transfer fixtures, not production eligibility logic.
// The real expiration trigger and callable functions live in the backend repo.
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') {
  throw new Error('Set FIRESTORE_EMULATOR_HOST=127.0.0.1:8080; local emulator only.')
}
const app = initializeApp({ projectId: 'demo-lost-n-found' }, 'marketplace-found-fixtures')
const db = getFirestore(app)
const DAY = 86400000
const fixtures = [
  { id: 'transfer-demo-backpack', title: 'Canvas backpack (120-day demo)', category: 'bags', days: 120 },
  { id: 'transfer-demo-speaker', title: 'Bluetooth speaker (91-day demo)', category: 'electronics', days: 91 },
  { id: 'transfer-demo-jacket', title: 'Winter jacket (30-day demo)', category: 'clothing', days: 30 },
  { id: 'transfer-demo-headphones', title: 'Headphones (1-day demo)', category: 'electronics', days: 1 },
]
try {
  const users = await db.collection('users').where('email', '==', 'alice@example.test').get()
  if (users.empty) throw new Error('Run npm run seed:emulators first to create Alice and Demo Campus.')
  const alice = users.docs[0].id
  const membership = await db.doc(`organizations/campus/organization_members/${alice}`).get()
  if (!membership.exists || membership.get('active') !== true || membership.get('banned') === true) {
    throw new Error('Alice needs active Demo Campus membership; run npm run seed:emulators first.')
  }
  const now = Date.now()
  for (const fixture of fixtures) {
    const ref = db.doc(`organizations/campus/posts/${fixture.id}`)
    const created = Timestamp.fromMillis(now - fixture.days * DAY)
    const expires = Timestamp.fromMillis(created.toMillis() + 90 * DAY)
    const added = await db.runTransaction(async tx => {
      // Never reopen a transferred report or reset the demo's progress on rerun.
      if ((await tx.get(ref)).exists) return false
      tx.create(ref, {
        author_id: alice, first_name: 'Alice', last_name: 'Demo', profile_picture: '',
        post_title: fixture.title,
        post_body: 'Fictional found item for the local sprint demo. Still unclaimed. No real item or transaction.',
        item_type: 'found', item_category: fixture.category, item_location: 'Demo Campus library',
        item_images: [], resolved: false, creation_date: created, occurred_at: created,
        // Prepared server-result fixtures make dates visible even without Functions.
        // No listing or notification is created; transfer still calls the backend.
        marketplace_expires_at: expires, marketplace_state: 'waiting',
      })
      return true
    })
    console.log(`${added ? 'Created' : 'Kept existing'}: ${fixture.title} | ${fixture.days >= 90 ? 'eligible by age' : `wait ${90 - fixture.days} days`} | /items/campus/${fixture.id}`)
  }
  console.log('Sign in as alice@example.test; open Your found posts. Actual transfer requires the Marketplace Functions emulator.')
} finally {
  await deleteApp(app)
}
