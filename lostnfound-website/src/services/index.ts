import { auth, db } from '../firebase/config'
import { createLostFoundService } from './lostFound'

export function getLostFoundService() {
  if (!auth.currentUser) throw new Error('Sign in before accessing lost and found.')
  return createLostFoundService(db, auth.currentUser.uid)
}

export type { Item, ItemInput, ItemType, ItemCategory, ItemStatus, Claim, ClaimStatus, ListingOptions } from './lostFound'
