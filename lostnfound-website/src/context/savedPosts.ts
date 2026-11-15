import { createContext, useContext } from 'react'
import type { SavedPost } from '../services/savedPosts'

export interface SavedPostsContextValue {
  posts: SavedPost[]
  loading: boolean
  error: string
  pending: ReadonlySet<string>
  isSaved: (organizationId: string, postId: string) => boolean
  save: (organizationId: string, postId: string) => Promise<void>
  remove: (id: string) => Promise<void>
  retry: () => void
}

export const SavedPostsContext = createContext<SavedPostsContextValue | null>(null)

export function useSavedPosts() {
  const context = useContext(SavedPostsContext)
  if (!context) throw new Error('useSavedPosts must be used within SavedPostsProvider')
  return context
}
