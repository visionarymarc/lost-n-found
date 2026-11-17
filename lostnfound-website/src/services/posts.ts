import { Timestamp, type Firestore } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import type { ItemInput } from './lostFound'
import type { PostMedia } from './postMediaTypes'

async function call<Result>(name: string, data?: unknown): Promise<{ data: Result }> {
  const { functions } = await import('../firebase/config')
  return httpsCallable<unknown, Result>(functions, name)(data)
}

export interface PostOrganization {
  id: string
  name: string
}
export interface Post {
  // Older posts omit this field; readers should use post.item_media ?? [].
  item_media?: PostMedia[]
  item_images?: string[]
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
export type PostCursor = string

type PostResponse = Omit<Post, 'creation_date' | 'occurred_at' | 'marketplace_expires_at'> & {
  creation_date: number | null
  occurred_at: number | null
  marketplace_expires_at: number | null
}
function decodePost(value: PostResponse, organizationName = ''): Post {
  return {
    ...value, organizationName, item_media: value.item_media ?? [],
    creation_date: value.creation_date == null ? null : Timestamp.fromMillis(value.creation_date),
    occurred_at: value.occurred_at == null ? null : Timestamp.fromMillis(value.occurred_at),
    marketplace_expires_at: value.marketplace_expires_at == null ? undefined : Timestamp.fromMillis(value.marketplace_expires_at),
  }
}

// Keep the service factory signature compatible with existing callers. Identity
// and all post database access are now handled by authenticated callable functions.
export function createPostService(db: Firestore, userId: string) {
  void db
  void userId
  return {
    async listOrganizations(): Promise<PostOrganization[]> {
      return (await call<PostOrganization[]>('listPostOrganizations')).data
    },
    async listPosts(org: PostOrganization, mine = false, cursor?: PostCursor) {
      const result = await call<{ posts: PostResponse[]; cursor: string | null }>('listPosts', {
        organizationUid: org.id, mine, ...(cursor ? { cursor } : {}),
      })
      return { posts: result.data.posts.map((post) => decodePost(post, org.name)), cursor: result.data.cursor ?? undefined }
    },
    async getPost(organizationUid: string, postId: string): Promise<Post | null> {
      const result = await call<PostResponse | null>('getPost', { organizationUid, postId })
      if (!result.data) return null
      const organizations = (await call<PostOrganization[]>('listPostOrganizations')).data
      return decodePost(result.data, organizations.find((org) => org.id === organizationUid)?.name ?? '')
    },
    async getMyCounts(organizationUid: string) {
      return (await call<{ total: number; resolved: number }>('getPostCounts', { organizationUid })).data
    },
    async setResolved(organizationUid: string, postId: string, resolved: boolean) {
      await call('setPostResolved', { organizationUid, postId, resolved })
    },
    async createPost(organizationUid: string, input: ItemInput & { locationId?: string }, postId: string, media: PostMedia[] = []): Promise<string> {
      const result = await call<string>('createPost', {
        organizationUid, postId, media,
        input: { ...input, occurredAt: input.occurredAt.toISOString() },
      })
      return result.data
    },
  }
}
