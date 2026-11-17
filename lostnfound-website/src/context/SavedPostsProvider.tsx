import { useEffect, useRef, useState, type ReactNode } from 'react'
import { db } from '../firebase/config'
import { useAuth } from './auth'
import { SavedPostsContext } from './savedPosts'
import { createSavedPostService, savedPostId, type SavedPost } from '../services/savedPosts'

function SavedPostsSession({ userId, children }: { userId: string | null; children: ReactNode }) {
  const [result, setResult] = useState<{ posts: SavedPost[]; error: string } | null>(null)
  const [version, setVersion] = useState(0)
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set())
  const inFlight = useRef(new Set<string>())

  useEffect(() => {
    if (!userId) return
    return createSavedPostService(db, userId).subscribe(
      (posts) => setResult({ posts, error: '' }),
      () => setResult({ posts: [], error: 'Could not load your saved posts. Please retry.' }),
    )
  }, [userId, version])

  async function change(id: string, write: (service: ReturnType<typeof createSavedPostService>) => Promise<void>) {
    if (!userId) throw new Error('Sign in to save posts.')
    if (inFlight.current.has(id)) return
    inFlight.current.add(id)
    setPending(new Set(inFlight.current))
    try {
      await write(createSavedPostService(db, userId))
    } finally {
      inFlight.current.delete(id)
      setPending(new Set(inFlight.current))
    }
  }

  const posts = result?.posts ?? []
  const ids = new Set(posts.map((post) => post.id))

  return (
    <SavedPostsContext.Provider value={{
      posts,
      loading: Boolean(userId && !result),
      error: result?.error ?? '',
      pending,
      isSaved: (orgId, postId) => ids.has(savedPostId(orgId, postId)),
      save: (orgId, postId) => change(savedPostId(orgId, postId), (service) => service.save(orgId, postId)),
      remove: (id) => change(id, (service) => service.remove(id)),
      retry: () => { setResult(null); setVersion((current) => current + 1) },
    }}>
      {children}
    </SavedPostsContext.Provider>
  )
}

export default function SavedPostsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  // Discard the previous account's bookmarks and pending UI state on sign-out/switch.
  return <SavedPostsSession key={user?.uid ?? 'guest'} userId={user?.uid ?? null}>{children}</SavedPostsSession>
}
