import { useEffect, useRef, useState } from 'react'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import { createPostService, type Post, type PostCursor, type PostOrganization } from '../../services/posts'

export type ProfileView = 'all' | 'active' | 'resolved' | 'communities'
interface Activity {
  uid: string
  view: ProfileView
  version: number
  organizations: PostOrganization[]
  posts: Post[]
  cursors: Record<string, PostCursor | undefined>
  total: number
  resolved: number
}

export default function useProfileActivity(view: ProfileView) {
  const { user } = useAuth()
  const [state, setState] = useState<Activity | null>(null)
  const [failure, setFailure] = useState<{ view: ProfileView; version: number; message: string } | null>(null)
  const [version, setVersion] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const generation = useRef(0)
  const busy = useRef(false)
  const current = state?.uid === user?.uid && state?.view === view && state.version === version ? state : null
  const error = failure?.view === view && failure.version === version ? failure.message : ''

  useEffect(() => {
    if (!user) return
    let active = true
    generation.current++
    const service = createPostService(db, user.uid)
    void service.listOrganizations().then(async organizations => {
      const [counts, pages] = await Promise.all([
        Promise.all(organizations.map(org => service.getMyCounts(org.id))),
        view === 'communities' ? [] : Promise.all(organizations.map(org => service.listPosts(org, true, undefined, view))),
      ])
      if (!active) return
      setState({
        uid: user.uid, view, version, organizations,
        posts: pages.flatMap(page => page.posts),
        cursors: Object.fromEntries(organizations.map((org, i) => [org.id, pages[i]?.cursor])),
        total: counts.reduce((sum, count) => sum + count.total, 0),
        resolved: counts.reduce((sum, count) => sum + count.resolved, 0),
      })
      setFailure(null)
    }).catch(() => {
      if (active) setFailure({ view, version, message: 'Your activity could not be loaded. Please try again.' })
    })
    return () => { active = false; generation.current++ }
  }, [user, view, version])

  async function loadMore() {
    if (!user || !current || busy.current || view === 'communities') return
    busy.current = true
    setLoadingMore(true)
    const request = generation.current
    try {
      const service = createPostService(db, user.uid)
      const pending = current.organizations.filter(org => current.cursors[org.id])
      const pages = await Promise.all(pending.map(org => service.listPosts(org, true, current.cursors[org.id], view)))
      if (request !== generation.current) return
      setState(previous => previous && ({
        ...previous,
        posts: [...new Map([...previous.posts, ...pages.flatMap(page => page.posts)].map(post => [`${post.organizationId}/${post.id}`, post])).values()],
        cursors: { ...previous.cursors, ...Object.fromEntries(pending.map((org, i) => [org.id, pages[i].cursor])) },
      }))
      setFailure(null)
    } catch {
      if (request === generation.current) setFailure({ view, version, message: 'More posts could not be loaded. Please try again.' })
    } finally {
      busy.current = false
      setLoadingMore(false)
    }
  }

  function updatePost(post: Post) {
    setState(previous => {
      if (!previous) return previous
      const original = previous.posts.find(item => item.id === post.id && item.organizationId === post.organizationId)
      return {
        ...previous,
        resolved: previous.resolved + Number(post.resolved) - Number(original?.resolved ?? post.resolved),
        posts: previous.posts.map(item => item === original ? post : item),
      }
    })
  }

  return {
    stats: state?.uid === user?.uid ? state : null,
    organizations: current?.organizations ?? [],
    posts: (current?.posts ?? []).filter(post => view === 'all' || post.resolved === (view === 'resolved'))
      .sort((a, b) => (b.creation_date?.toMillis() ?? 0) - (a.creation_date?.toMillis() ?? 0)),
    loading: !current && !error, error, loadingMore,
    hasMore: Object.values(current?.cursors ?? {}).some(Boolean),
    loadMore, updatePost,
    retry: () => setVersion(value => value + 1),
  }
}
