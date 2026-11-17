import {
  collection,
  doc,
  getDoc,
  getDocs,
  getCountFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  type Firestore,
  type QueryDocumentSnapshot,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore'
import { createLostFoundService, type ItemInput } from './lostFound'

export interface PostOrganization {
  id: string
  name: string
}
export interface Post {
  id: string
  organizationId: string
  organizationName: string
  author_id: string
  first_name: string
  last_name: string
  profile_picture: string
  creation_date: Timestamp | null
  marketplace_expires_at?: Timestamp
  marketplace_state?: string
  marketplace_listing_id?: string
  resolved: boolean
  post_title: string
  post_body: string
  item_category: string
  item_type: 'lost' | 'found'
  item_location: string
  location_id?: string
  occurred_at: Timestamp | null
}
export type PostCursor = QueryDocumentSnapshot<DocumentData>

export function createPostService(db: Firestore, userId: string) {
  function organizationRef(id: string) {
    if (!id || id.includes('/')) throw new Error('Choose a valid organization.')
    return doc(db, 'organizations', id)
  }
  return {
    async listPosts(org: PostOrganization, mine = false, cursor?: PostCursor) {
      const constraints: QueryConstraint[] = mine
        ? [where('author_id', '==', userId)]
        : []
      constraints.push(orderBy('creation_date', 'desc'))
      if (cursor) {
        if (cursor.ref.parent.path !== `organizations/${org.id}/posts`)
          throw new Error('Invalid post cursor.')
        constraints.push(startAfter(cursor))
      }
      constraints.push(limit(24))
      const snapshot = await getDocs(
        query(collection(organizationRef(org.id), 'posts'), ...constraints),
      )
      return {
        posts: snapshot.docs.map(
          (document) =>
            ({
              ...document.data(),
              id: document.id,
              organizationId: org.id,
              organizationName: org.name,
            }) as Post,
        ),
        cursor: snapshot.size === 24 ? snapshot.docs.at(-1) : undefined,
      }
    },
    async getPost(orgId: string, postId: string): Promise<Post | null> {
      if (!postId || postId.includes('/')) throw new Error('Invalid post ID.')
      const snapshot = await getDoc(
        doc(organizationRef(orgId), 'posts', postId),
      )

      const orgName = await getDoc(organizationRef(orgId))
      
      return snapshot.exists()
        ? ({
          ...snapshot.data(),
          id: postId,
          organizationId: orgId,
          organizationName: orgName.get("organization_name"),
        } as Post)
        : null
    },
    async getMyCounts(orgId: string) {
      const posts = collection(organizationRef(orgId), 'posts')
      const own = where('author_id', '==', userId)
      const [total, resolved] = await Promise.all([
        getCountFromServer(query(posts, own)),
        getCountFromServer(query(posts, own, where('resolved', '==', true))),
      ])
      return { total: total.data().count, resolved: resolved.data().count }
    },
    async setResolved(orgId: string, postId: string, resolved: boolean) {
      if (!postId || postId.includes('/')) throw new Error('Invalid post ID.')
      try {
        await updateDoc(doc(organizationRef(orgId), 'posts', postId), {
          resolved,
        });
      } catch (error) {
        // Log the underlying error internally for debugging purposes
        console.error(`Failed to update resolved status for post ${postId} in org ${orgId}:`, error);
        throw error;
      }
    },
    async listOrganizations(): Promise<PostOrganization[]> {
      const organizations = await createLostFoundService(
        db,
        userId,
      ).getMyOrganizations()
      return organizations.map((org) => ({
        id: org.id,
        name: org.organization_name,
      }))
    },
    async createPost(
      organizationUid: string,
      input: ItemInput & { locationId?: string },
      postId: string,
      displayName?: string,
      profilePicture?: string,
    ): Promise<string> {
      // In node/test environments without functions emulator or client window, write directly to Firestore
      if (typeof window === 'undefined') {
        const org = organizationRef(organizationUid)
        if (!postId || postId.includes('/')) throw new Error('Invalid post ID.')
        const clean = (value: string, max: number) => {
          if (!value.trim() || value.trim().length > max)
            throw new Error('Check the post field lengths.')
          return value.trim()
        }
        if (
          !['lost', 'found'].includes(input.type) ||
          ![
            'electronics',
            'clothing',
            'keys',
            'bags',
            'identification',
            'other',
          ].includes(input.category)
        )
          throw new Error('Choose a valid post type and category.')
        if (
          !Number.isFinite(input.occurredAt.getTime()) ||
          input.occurredAt.getTime() > Date.now()
        )
          throw new Error('Choose a date that is today or earlier.')
        // A stable ID prevents a retry from creating a second post after an uncertain response.
        const ref = doc(collection(org, 'posts'), postId)
        const nameParts = (displayName || '').trim().split(/\s+/)
        const postData: Record<string, unknown> = {
          first_name: nameParts[0] || '',
          last_name: nameParts.slice(1).join(' '),
          profile_picture: profilePicture || '',
          author_id: userId,
          creation_date: serverTimestamp(),
          resolved: false,
          post_title: clean(input.title, 120),
          post_body: clean(input.description, 2000),
          item_category: input.category,
          item_images: [],
          item_type: input.type,
          item_location: clean(input.location, 200),
          occurred_at: Timestamp.fromDate(input.occurredAt),
        }
        if (input.locationId) {
          postData.location_id = input.locationId
        }
        await setDoc(ref, postData)
        return ref.id
      }

      const { functions } = await import('../firebase/config')
      const { httpsCallable } = await import('firebase/functions')
      const createPostFunction = httpsCallable<
        {
          organizationUid: string
          postId: string
          input: {
            type: ItemInput['type']
            title: string
            description: string
            category: ItemInput['category']
            location: string
            occurredAt: string
            locationId?: string
          }
        },
        string
      >(functions, 'createPost')

      const result = await createPostFunction({
        organizationUid,
        postId,
        input: {
          type: input.type,
          title: input.title,
          description: input.description,
          category: input.category,
          location: input.location,
          occurredAt: input.occurredAt.toISOString(),
          ...(input.locationId ? { locationId: input.locationId } : {}),
        },
      })

      return result.data
    },
  }
}
