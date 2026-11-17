// Static display fixtures only; backend workflows live in lostnfound-cloudfunctions.
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') {
  throw new Error('This preview requires FIRESTORE_EMULATOR_HOST=127.0.0.1:8080')
}
const app = initializeApp({ projectId: 'demo-lost-n-found' }, 'marketplace-preview')
const db = getFirestore(app)
try {
  const users = await db.collection('users').get()
  const seller = users.docs.find(user => user.get('email') === 'bob@example.test')
  if (!seller) throw new Error('Run npm run seed:emulators first.')
  const fixtures = [
    { id: 'preview-backpack', title: 'Blue backpack (demo)', item_category: 'bags', condition: 'good', listing_type: 'donation' },
    { id: 'preview-headphones', title: 'Over-ear headphones (demo)', item_category: 'electronics', condition: 'fair', listing_type: 'sale' },
    { id: 'preview-jacket', title: 'Campus jacket (demo)', item_category: 'clothing', condition: 'like-new', listing_type: 'donation' },
  ]
  const now = Timestamp.now()
  const created = Timestamp.fromMillis(now.toMillis() - 91 * 86400000)
  const expires = Timestamp.fromMillis(now.toMillis() - 86400000)
  const batch = db.batch()
  for (const { id, ...listing } of fixtures) {
    batch.set(db.doc(`organizations/campus/posts/${id}`), {
      author_id: seller.id, first_name: 'Bob', last_name: 'Demo', profile_picture: '',
      post_title: listing.title, post_body: 'Fictional item for local display testing only.',
      item_type: 'found', item_category: listing.item_category, item_location: 'Demo Campus library', item_images: [],
      creation_date: created, occurred_at: created, resolved: true,
      marketplace_expires_at: expires, marketplace_state: 'transferred', marketplace_listing_id: id,
    })
    batch.set(db.doc(`organizations/campus/marketplace/${id}`), {
      ...listing, author_id: seller.id, source_post_id: id, status: 'available',
      description: 'Fictional local demo listing. No real item or transaction. ' +
        (listing.listing_type === 'donation' ? 'Free to the community.' : 'Price and collection would be agreed privately.'),
      created_at: now, updated_at: now,
    })
  }
  await batch.commit()
  console.log('Seeded 3 fictional Marketplace preview listings in Demo Campus (2 donations, 1 sale).')
} finally {
  await deleteApp(app)
}
