const { Timestamp, FieldValue } = require('firebase-admin/firestore')
const { HttpsError } = require('firebase-functions/v2/https')
const { createHash } = require('node:crypto')
const HOLDING_DAYS = 90
const CONDITIONS = ['like-new', 'good', 'fair', 'needs-repair']
const CATEGORIES = ['electronics', 'clothing', 'keys', 'bags', 'other']
function id(value) {
  if (
    typeof value !== 'string' ||
    !value ||
    value.includes('/') ||
    value === '.' ||
    value === '..' ||
    value.length > 128
  )
    throw new HttpsError('invalid-argument', 'Invalid item or organization.')
  return value
}
function authenticated(uid) {
  if (!uid)
    throw new HttpsError('unauthenticated', 'Sign in to use Marketplace.')
  return id(uid)
}
function member(snapshot) {
  return (
    snapshot.exists &&
    snapshot.get('active') === true &&
    snapshot.get('banned') !== true
  )
}
function eligiblePost(post) {
  return (
    post &&
    post.item_type === 'found' &&
    CATEGORIES.includes(post.item_category) &&
    !post.resolved &&
    !post.marketplace_listing_id
  )
}
function clean(value, max, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    throw new HttpsError(
      'invalid-argument',
      `${label} must contain 1–${max} characters.`,
    )
  return value.trim()
}
function listingInput(input) {
  if (
    !input ||
    !['sale', 'donation'].includes(input.listing_type) ||
    !CONDITIONS.includes(input.condition)
  )
    throw new HttpsError(
      'invalid-argument',
      'Choose a listing type and item condition.',
    )
  return {
    title: clean(input.title, 120, 'Title'),
    description: clean(input.description, 2000, 'Description'),
    condition: input.condition,
    listing_type: input.listing_type,
  }
}
// Re-read inside a transaction: duplicate/out-of-order events cannot reset the clock.
async function initializeExpiration(db, ref) {
  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref)
    const post = snapshot.data()
    if (
      !post ||
      post.item_type !== 'found' ||
      !CATEGORIES.includes(post.item_category) ||
      post.marketplace_listing_id ||
      !post.creation_date?.toMillis
    )
      return false
    const expires =
      post.marketplace_expires_at ||
      Timestamp.fromMillis(
        post.creation_date.toMillis() + HOLDING_DAYS * 86400000,
      )
    const state = post.resolved
      ? 'paused'
      : post.marketplace_state === 'eligible'
        ? 'eligible'
        : 'waiting'
    if (post.marketplace_expires_at && post.marketplace_state === state)
      return false
    tx.update(ref, {
      marketplace_expires_at: expires,
      marketplace_state: state,
    })
    return true
  })
}
async function notifyExpiredPost(db, ref, now = Timestamp.now()) {
  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref)
    const post = snapshot.data()
    if (
      !post ||
      post.marketplace_state !== 'waiting' ||
      !post.marketplace_expires_at ||
      post.marketplace_expires_at.toMillis() > now.toMillis()
    )
      return false
    if (!eligiblePost(post)) {
      tx.update(ref, { marketplace_state: 'paused' })
      return false
    }
    const orgId = ref.parent.parent.id
    const notificationId = createHash('sha256').update(ref.path).digest('hex')
    const notification = db.doc(
      `users/${id(post.author_id)}/notifications/marketplace-${notificationId}`,
    )
    const existing = await tx.get(notification)
    tx.update(ref, { marketplace_state: 'eligible' })
    if (!existing.exists)
      tx.create(notification, {
        type: 'marketplace_eligible',
        organization_id: orgId,
        post_id: ref.id,
        post_title: post.post_title,
        read: false,
        created_at: FieldValue.serverTimestamp(),
      })
    return true
  })
}
async function processExpirations(db, now = Timestamp.now()) {
  let processed = 0
  // Bounded runs; leftovers are picked up on the next scheduled invocation.
  for (let page = 0; page < 10; page++) {
    const due = await db
      .collectionGroup('posts')
      .where('marketplace_state', '==', 'waiting')
      .where('marketplace_expires_at', '<=', now)
      .orderBy('marketplace_expires_at')
      .limit(100)
      .get()
    if (due.empty) break
    for (const document of due.docs) {
      if (document.ref.parent.parent?.parent.path !== 'organizations') continue
      await notifyExpiredPost(db, document.ref, now)
      processed++
    }
  }
  return processed
}
async function transferFoundPost(db, uid, input, now = Timestamp.now()) {
  authenticated(uid)
  const orgId = id(input?.organizationId),
    postId = id(input?.postId)
  const fields = listingInput(input)
  const source = db.doc(`organizations/${orgId}/posts/${postId}`)
  const listing = db.doc(`organizations/${orgId}/marketplace/${postId}`)
  return db.runTransaction(async (tx) => {
    const [sourceSnap, listingSnap, membership] = await Promise.all([
      tx.get(source),
      tx.get(listing),
      tx.get(db.doc(`organizations/${orgId}/organization_members/${uid}`)),
    ])
    const post = sourceSnap.data()
    if (!member(membership) || !post || post.author_id !== uid)
      throw new HttpsError(
        'permission-denied',
        'Only the author with an active membership can transfer this post.',
      )
    if (listingSnap.exists) return { listingId: listing.id } // Retry after an uncertain response.
    if (
      !eligiblePost(post) ||
      !post.marketplace_expires_at ||
      post.marketplace_expires_at.toMillis() > now.toMillis()
    )
      throw new HttpsError(
        'failed-precondition',
        'This found post is not eligible for Marketplace yet.',
      )
    tx.create(listing, {
      ...fields,
      author_id: uid,
      source_post_id: postId,
      item_category: post.item_category,
      status: 'available',
      created_at: FieldValue.serverTimestamp(),
      updated_at: FieldValue.serverTimestamp(),
    })
    tx.update(source, {
      resolved: true,
      marketplace_listing_id: listing.id,
      marketplace_state: 'transferred',
    })
    return { listingId: listing.id }
  })
}
async function closeListing(db, uid, input) {
  authenticated(uid)
  const orgId = id(input?.organizationId),
    listingId = id(input?.listingId)
  if (!['completed', 'withdrawn'].includes(input?.status))
    throw new HttpsError('invalid-argument', 'Choose completed or withdrawn.')
  return db.runTransaction(async (tx) => {
    const ref = db.doc(`organizations/${orgId}/marketplace/${listingId}`)
    const [listing, membership] = await Promise.all([
      tx.get(ref),
      tx.get(db.doc(`organizations/${orgId}/organization_members/${uid}`)),
    ])
    if (!member(membership) || listing.get('author_id') !== uid)
      throw new HttpsError(
        'permission-denied',
        'Only the listing author can close it.',
      )
    if (listing.get('status') === input.status) return { status: input.status }
    if (listing.get('status') !== 'available')
      throw new HttpsError(
        'failed-precondition',
        'This listing is already closed.',
      )
    tx.update(ref, {
      status: input.status,
      updated_at: FieldValue.serverTimestamp(),
    })
    return { status: input.status }
  })
}
async function startMarketplaceChat(db, uid, input) {
  authenticated(uid)
  const orgId = id(input?.organizationId),
    listingId = id(input?.listingId)
  return db.runTransaction(async (tx) => {
    const listing = await tx.get(
      db.doc(`organizations/${orgId}/marketplace/${listingId}`),
    )
    const seller = listing.get('author_id')
    if (!listing.exists || listing.get('status') !== 'available')
      throw new HttpsError(
        'failed-precondition',
        'This listing is no longer available.',
      )
    if (seller === uid)
      throw new HttpsError('failed-precondition', 'This is your own listing.')
    const [buyerMember, sellerMember, buyerProfile, sellerProfile] =
      await Promise.all([
        tx.get(db.doc(`organizations/${orgId}/organization_members/${uid}`)),
        tx.get(
          db.doc(`organizations/${orgId}/organization_members/${id(seller)}`),
        ),
        tx.get(db.doc(`public_profiles/${uid}`)),
        tx.get(db.doc(`public_profiles/${seller}`)),
      ])
    if (!member(buyerMember) || !member(sellerMember))
      throw new HttpsError(
        'permission-denied',
        'Both users need active community memberships.',
      )
    const conversationId = createHash('sha256')
      .update(
        JSON.stringify([
          'marketplace',
          orgId,
          listingId,
          ...[uid, seller].sort(),
        ]),
      )
      .digest('hex')
    const ref = db.doc(`user_messages/${conversationId}`)
    const existing = await tx.get(ref)
    if (!existing.exists)
      tx.create(ref, {
        messenger_id: uid,
        poster_id: seller,
        organization_id: orgId,
        marketplace_listing_id: listingId,
        post_id: listing.get('source_post_id'),
        post_title: listing.get('title'),
        messenger_first_name:
          buyerProfile.get('displayName') || 'Community member',
        messenger_last_name: '',
        messenger_profile_picture: buyerProfile.get('photoURL') || '',
        poster_first_name:
          sellerProfile.get('displayName') || 'Community member',
        poster_last_name: '',
        poster_profile_picture: sellerProfile.get('photoURL') || '',
        created_at: FieldValue.serverTimestamp(),
      })
    return { conversationId }
  })
}
module.exports = {
  HOLDING_DAYS,
  initializeExpiration,
  notifyExpiredPost,
  processExpirations,
  transferFoundPost,
  closeListing,
  startMarketplaceChat,
}
