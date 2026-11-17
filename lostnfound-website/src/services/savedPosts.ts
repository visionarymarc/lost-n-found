import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore'

export interface SavedPost {
  id: string
  organization_id: string
  post_id: string
  saved_at: Timestamp | null
}

function validId(value: string) {
  if (!value.trim() || value.length > 200 || value.includes('/'))
    throw new Error('Invalid saved post reference.')
}

export function savedPostId(organizationId: string, postId: string) {
  validId(organizationId)
  validId(postId)
  // Encode each part separately so IDs containing the separator cannot collide.
  return `${encodeURIComponent(organizationId)}:${encodeURIComponent(postId)}`
}

export function createSavedPostService(db: Firestore, userId: string) {
  validId(userId)
  const savedPosts = collection(db, 'users', userId, 'saved_posts')

  return {
    subscribe(onChange: (posts: SavedPost[]) => void, onError: () => void) {
      return onSnapshot(query(savedPosts, orderBy('saved_at', 'desc')), { includeMetadataChanges: true }, (snapshot) => {
        // Keep the existing UI until the server acknowledges a save/removal.
        // Otherwise a failed/offline deletion could appear to have succeeded.
        if (snapshot.metadata.hasPendingWrites) return
        onChange(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }) as SavedPost))
      }, onError)
    },

    async save(organizationId: string, postId: string) {
      const ref = doc(savedPosts, savedPostId(organizationId, postId))
      // Repeated saves, including from another tab, preserve one bookmark and its date.
      await runTransaction(db, async (transaction) => {
        if ((await transaction.get(ref)).exists()) return
        transaction.set(ref, {
          organization_id: organizationId,
          post_id: postId,
          saved_at: serverTimestamp(),
        })
      })
    },

    async remove(id: string) {
      if (!id || id.includes('/')) throw new Error('Invalid saved post.')
      await deleteDoc(doc(savedPosts, id))
    },
  }
}
