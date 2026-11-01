// Optional local fixtures. Never runs against a production Firebase project.
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { initializeExpiration, processExpirations, transferFoundPost } from '../functions/marketplace/marketplace.cjs'
if (!['127.0.0.1:8080', 'localhost:8080'].includes(process.env.FIRESTORE_EMULATOR_HOST)) throw new Error('Start the local demo emulators and set FIRESTORE_EMULATOR_HOST=127.0.0.1:8080')
const app = initializeApp({ projectId: 'demo-lost-n-found' }, 'marketplace-demo')
const db = getFirestore(app)
try {
  const users = await db.collection('users').get()
  const alice = users.docs.find(user => user.get('email') === 'alice@example.test')?.id
  const bob = users.docs.find(user => user.get('email') === 'bob@example.test')?.id
  if (!alice || !bob) throw new Error('Run npm run seed:emulators first.')
  for (const [id, uid, title, type, days] of [
    ['market-eligible', alice, 'Canvas backpack', null, 91],
    ['market-waiting', alice, 'Recently found headphones', null, 1],
    ['market-donation', bob, 'Blue study bag', 'donation', 92],
    ['market-sale', bob, 'Over-ear headphones', 'sale', 93],
  ]) {
    const ref = db.doc(`organizations/campus/posts/${id}`)
    if ((await ref.get()).exists) continue
    await ref.set({ author_id: uid, first_name: uid === alice ? 'Alice' : 'Bob', last_name: 'Demo', profile_picture: '', post_title: title, post_body: 'Fictional local demo item. Light wear; ready for a new home.', item_type: 'found', item_category: title.includes('headphones') ? 'electronics' : 'bags', item_location: 'Campus library', item_images: [], resolved: false, creation_date: Timestamp.fromMillis(Date.now() - days * 86400000), occurred_at: Timestamp.fromMillis(Date.now() - days * 86400000) })
    await initializeExpiration(db, ref)
    if (type) await transferFoundPost(db, uid, { organizationId: 'campus', postId: id, title, description: 'Fictional local demo item. Light wear; ready for a new home.', condition: 'good', listing_type: type })
  }
  await processExpirations(db)
  console.log('Marketplace demo ready: Alice has one eligible and one waiting post; Bob has sale and donation listings.')
} finally { await deleteApp(app) }
