import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  type QueryDocumentSnapshot,
  type DocumentData,
  type Timestamp,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { db, functions } from '../firebase/config'

export const conditions = ['like-new', 'good', 'fair', 'needs-repair'] as const
export const categories = [
  'electronics',
  'clothing',
  'keys',
  'bags',
  'other',
] as const
import type { MediaSource } from './postMediaTypes'

export interface MarketplaceListing extends MediaSource {
  id: string
  organizationId: string
  source_post_id: string
  author_id: string
  title: string
  description: string
  item_category: string
  condition: (typeof conditions)[number]
  listing_type: 'sale' | 'donation'
  status: 'available' | 'completed' | 'withdrawn'
  created_at: Timestamp | null
}
export interface ListingInput {
  organizationId: string
  postId: string
  title: string
  description: string
  condition: string
  listing_type: string
}
export type ListingCursor = QueryDocumentSnapshot<DocumentData>
function collectionPath(orgId: string) {
  if (!orgId || orgId.includes('/')) throw new Error('Choose a community.')
  return `organizations/${orgId}/marketplace`
}
export async function listMarketplace(orgId: string, cursor?: ListingCursor) {
  const path = collectionPath(orgId)
  if (cursor && cursor.ref.parent.path !== path)
    throw new Error('Invalid cursor.')
  const result = await getDocs(
    query(
      collection(db, path),
      orderBy('created_at', 'desc'),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(24),
    ),
  )
  return {
    listings: result.docs.map(
      (item) =>
        ({
          ...item.data(),
          id: item.id,
          organizationId: orgId,
        }) as MarketplaceListing,
    ),
    cursor: result.size === 24 ? result.docs.at(-1) : undefined,
  }
}
export async function getMarketplaceListing(orgId: string, listingId: string) {
  if (!listingId || listingId.includes('/')) throw new Error('Invalid listing.')
  const item = await getDoc(doc(db, collectionPath(orgId), listingId))
  return item.exists()
    ? ({
        ...item.data(),
        id: item.id,
        organizationId: orgId,
      } as MarketplaceListing)
    : null
}
export async function getSellerProfile(uid: string) {
  const profile = await getDoc(doc(db, 'public_profiles', uid))
  return profile.exists()
    ? {
        displayName: String(profile.data().displayName || 'Community member'),
        photoURL: String(profile.data().photoURL || ''),
      }
    : null
}
export const transferFoundPost = async (input: ListingInput) =>
  (
    await httpsCallable<ListingInput, { listingId: string }>(
      functions,
      'transferFoundPost',
    )(input)
  ).data
export interface TransactionReport {
  sale_amount_minor: number
  donated_amount_minor: number
  donation_status: 'none' | 'pledged' | 'reported'
  charity_name: string
  transaction_date: string
  notes: string
}

export const closeMarketplaceListing = async (input: {
  organizationId: string
  listingId: string
} & ({ status: 'withdrawn' } | { status: 'completed'; report: TransactionReport })) => (await httpsCallable(functions, 'closeMarketplaceListing')(input)).data
export const startMarketplaceChat = async (input: {
  organizationId: string
  listingId: string
}) =>
  (
    await httpsCallable<typeof input, { conversationId: string }>(
      functions,
      'startMarketplaceChat',
    )(input)
  ).data
export function marketplaceError(error: unknown) {
  const code = (error as { code?: string })?.code
  if (
    code === 'functions/unavailable' ||
    code === 'functions/internal' ||
    code === 'functions/not-found'
  )
    return 'Marketplace services are unavailable. Please try again later.'
  if (
    typeof code === 'string' &&
    code.startsWith('functions/') &&
    error instanceof Error
  )
    return error.message
  return 'Could not load or save Marketplace data. Check your connection and community access, then try again.'
}
