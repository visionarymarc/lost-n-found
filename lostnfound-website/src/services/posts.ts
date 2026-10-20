import { collection, doc, serverTimestamp, setDoc, Timestamp, type Firestore } from 'firebase/firestore'
import { createLostFoundService, type ItemInput } from './lostFound'

export interface PostOrganization { id: string; name: string }

export function createPostService(db: Firestore, userId: string) {
  function organizationRef(id: string) {
    if (!id || id.includes('/')) throw new Error('Choose a valid organization.')
    return doc(db, 'organizations', id)
  }
  return {
    async listOrganizations(): Promise<PostOrganization[]> {
      const organizations = await createLostFoundService(db, userId).getMyOrganizations()
      return organizations.map(org => ({ id: org.id, name: org.organization_name }))
    },
    async createPost(orgId: string, input: ItemInput, postId: string): Promise<string> {
      const org = organizationRef(orgId)
      if (!postId || postId.includes('/')) throw new Error('Invalid post ID.')
      const clean = (value: string, max: number) => {
        if (!value.trim() || value.trim().length > max) throw new Error('Check the post field lengths.')
        return value.trim()
      }
      if (!['lost', 'found'].includes(input.type)
        || !['electronics', 'clothing', 'keys', 'bags', 'identification', 'other'].includes(input.category)) throw new Error('Choose a valid post type and category.')
      if (!Number.isFinite(input.occurredAt.getTime()) || input.occurredAt.getTime() > Date.now()) throw new Error('Choose a date that is today or earlier.')
      // A stable ID prevents a retry from creating a second post after an uncertain response.
      const ref = doc(collection(org, 'posts'), postId)
      await setDoc(ref, {
        author_id: userId, creation_date: serverTimestamp(), resolved: false,
        post_title: clean(input.title, 120), post_body: clean(input.description, 2000),
        item_category: input.category, item_images: [],
        item_type: input.type, item_location: clean(input.location, 200),
        occurred_at: Timestamp.fromDate(input.occurredAt),
      })
      return ref.id
    },
  }
}
