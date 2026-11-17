import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useSavedPosts } from '../../context/savedPosts'
import { useAuth } from '../../context/auth'
import type { SavedPost } from '../../services/savedPosts'
import type { Post } from '../../services/posts'
import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'
import PostCard from '../../components/PostCard'

type PostResult = { kind: 'ready'; post: Post } | { kind: 'unavailable' | 'error' }

function SavedPostEntry({ bookmark }: { bookmark: SavedPost }) {
  const { user } = useAuth()
  const saved = useSavedPosts()
  const [result, setResult] = useState<PostResult | null>(null)
  const [version, setVersion] = useState(0)
  const [removeError, setRemoveError] = useState('')
  const { organization_id: organizationId, post_id: postId } = bookmark

  useEffect(() => {
    if (!user) return
    // Always read the source under the current user's permissions. No post text
    // is copied into bookmarks, including when access to a community is lost.
    let stopPost: (() => void) | undefined
    const stopMembership = onSnapshot(
      doc(db, 'organizations', organizationId, 'organization_members', user.uid),
      (membership) => {
        stopPost?.()
        if (!membership.exists() || membership.data().active !== true || membership.data().banned === true) {
          setResult({ kind: 'unavailable' })
          return
        }
        stopPost = onSnapshot(doc(db, 'organizations', organizationId, 'posts', postId), (snapshot) => {
          setResult(snapshot.exists() ? {
            kind: 'ready',
            post: { ...snapshot.data(), id: postId, organizationId, organizationName: '' } as Post,
          } : { kind: 'unavailable' })
        }, (error) => {
          setResult({ kind: error.code === 'permission-denied' ? 'unavailable' : 'error' })
        })
      },
      (error) => {
        stopPost?.()
        setResult({ kind: error.code === 'permission-denied' ? 'unavailable' : 'error' })
      },
    )
    return () => { stopMembership(); stopPost?.() }
  }, [user, organizationId, postId, version])

  async function remove() {
    setRemoveError('')
    try {
      await saved.remove(bookmark.id)
    } catch {
      setRemoveError('Could not remove this bookmark. Please try again.')
    }
  }

  if (!result) return <div className="surface p-8" role="status">Loading saved post…</div>
  // The source listener owns status changes, so an older action cannot restore
  // content after the membership listener has marked it unavailable.
  if (result.kind === 'ready') return <PostCard post={result.post} onUpdate={() => {}} />

  return (
    <article className="surface p-6">
      <Icon name="bookmark" className="mb-4 size-7 text-muted-foreground" />
      <h2 className="text-xl text-primary">{result.kind === 'unavailable' ? 'Post unavailable' : 'Could not load this post'}</h2>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        {result.kind === 'unavailable'
          ? 'This post was removed or you no longer have access to its community. You can remove the bookmark.'
          : 'Check your connection and try again. Your bookmark is still saved.'}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="button-secondary" onClick={() => { setResult(null); setVersion((current) => current + 1) }}>Try again</button>
        <button type="button" className="button-secondary" disabled={saved.pending.has(bookmark.id)} onClick={() => { void remove() }}>
          {saved.pending.has(bookmark.id) ? 'Removing…' : 'Remove bookmark'}
        </button>
      </div>
      {removeError && <p role="alert" className="mt-3 text-sm text-red-700">{removeError}</p>}
    </article>
  )
}

export default function SavedPosts() {
  const { user } = useAuth()
  const saved = useSavedPosts()
  const [visibleCount, setVisibleCount] = useState(12)

  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">Worth another look</p>
          <h1>Saved posts</h1>
          <p>Keep possible matches close. Only you can see your saved list.</p>
        </div>
        <Link to="/loggedin" className="button-secondary"><Icon name="compass" className="size-4" />Browse posts</Link>
      </div>

      {saved.loading ? (
        <div className="surface p-10 text-center" role="status">Loading your saved posts…</div>
      ) : saved.error ? (
        <FeedbackState error icon="bookmark" title="Your saved posts couldn't load" description={saved.error}>
          <button type="button" className="button-primary" onClick={saved.retry}>Try again</button>
        </FeedbackState>
      ) : saved.posts.length === 0 ? (
        <FeedbackState icon="bookmark" title="Keep a possible match for later" description="Tap Save post on anything worth another look. Your bookmarks will be waiting here.">
          <Link to="/loggedin" className="button-primary">Explore your community<Icon name="arrow" className="size-4" /></Link>
        </FeedbackState>
      ) : (
        <>
          <p className="mb-5 text-sm text-muted-foreground" role="status">
            {saved.posts.length} saved {saved.posts.length === 1 ? 'post' : 'posts'} · Most recently saved first
          </p>
          <div className="post-grid">
            {saved.posts.slice(0, visibleCount).map((bookmark) => <SavedPostEntry key={`${user?.uid}:${bookmark.id}`} bookmark={bookmark} />)}
          </div>
          {saved.posts.length > visibleCount && <div className="mt-8 text-center">
            <button type="button" className="button-secondary" onClick={() => setVisibleCount((count) => count + 12)}>Load more saved posts</button>
          </div>}
        </>
      )}
    </AppShell>
  )
}
