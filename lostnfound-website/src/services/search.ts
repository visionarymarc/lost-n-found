import {
  collection, documentId, getDocs, limit, orderBy, query, startAfter,
  type Firestore, type QueryDocumentSnapshot, type DocumentData,
} from 'firebase/firestore'
import { createLostFoundService, type Organization } from './lostFound'
import { createPostService, type Post, type PostCursor } from './posts'

export interface SearchUser {
  id: string
  displayName: string
  photoURL: string
}
export interface SearchData {
  users: SearchUser[]
  organizations: Organization[]
  posts: Post[]
  communityError?: string
}

// Firestore has no native full-text search. Read permitted records in pages,
// then match locally. Never query private profiles or the legacy users collection.
export async function loadSearchData(db: Firestore, uid: string, signal?: AbortSignal): Promise<SearchData> {
  signal?.throwIfAborted()
  const postsService = createPostService(db, uid)
  async function loadUsers() {
    const users: SearchUser[] = []
    let cursor: QueryDocumentSnapshot<DocumentData> | undefined
    do {
      signal?.throwIfAborted()
      const page = await getDocs(query(
        collection(db, 'public_profiles'), orderBy(documentId()),
        ...(cursor ? [startAfter(cursor)] : []), limit(100),
      ))
      for (const document of page.docs) {
        const data = document.data()
        users.push({ id: document.id, displayName: data.displayName, photoURL: data.photoURL })
      }
      cursor = page.size === 100 ? page.docs.at(-1) : undefined
    } while (cursor)
    return users
  }
  async function loadCommunities() {
    const organizations = await createLostFoundService(db, uid).getMyOrganizations()
    const posts: Post[] = []
    for (const org of organizations) {
      let cursor: PostCursor | undefined
      do {
        signal?.throwIfAborted()
        const page = await postsService.listPosts({ id: org.id, name: org.organization_name }, false, cursor)
        posts.push(...page.posts)
        cursor = page.cursor
      } while (cursor)
    }
    return { organizations, posts }
  }
  const [users, communities] = await Promise.allSettled([loadUsers(), loadCommunities()])
  signal?.throwIfAborted()
  if (users.status === 'rejected') throw users.reason
  return communities.status === 'fulfilled'
    ? { users: users.value, ...communities.value }
    : { users: users.value, organizations: [], posts: [], communityError: 'People results are available, but your community items could not be loaded. Refresh to try again.' }
}

export function filterSearchResults(data: SearchData, search: string, memberId = ''): SearchData {
  const normalize = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  const terms = normalize(search).trim().split(/\s+/).filter(Boolean)
  const matches = (...values: string[]) => {
    const text = normalize(values.join(' '))
    return terms.every((term) => text.includes(term))
  }
  return {
    users: memberId ? [] : data.users.filter((user) => matches(user.displayName))
      .sort((a, b) => a.displayName.localeCompare(b.displayName)),
    organizations: memberId ? [] : data.organizations.filter((org) => matches(org.organization_name, org.org_room_number ?? '')),
    posts: data.posts.filter((post) => (!memberId || post.author_id === memberId) && matches(
      post.post_title, post.post_body, post.item_category, post.item_location, post.item_type, post.organizationName,
    )).sort((a, b) => (b.creation_date?.toMillis() ?? 0) - (a.creation_date?.toMillis() ?? 0)),
  }
}
