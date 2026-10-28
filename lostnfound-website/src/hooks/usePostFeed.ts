import { useEffect, useRef, useState } from 'react'
import { db } from '../firebase/config'
import { useAuth } from '../context/auth'
import {
  createPostService,
  type Post,
  type PostCursor,
  type PostOrganization,
} from '../services/posts'

interface FeedState {
  organizations: PostOrganization[]
  posts: Post[]
  cursors: Record<string, PostCursor | undefined>
  counts: { total: number; resolved: number } | null
  version: number
}
export function usePostFeed(mine = false) {
  const { user } = useAuth()
  const [state, setState] = useState<FeedState | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const busy = useRef(false)
  const generation = useRef(0)
  useEffect(() => {
    if (!user) return
    let active = true
    const current = ++generation.current
    const service = createPostService(db, user.uid)
    service
      .listOrganizations()
      .then(async (organizations) => {
        const pages = await Promise.all(
          organizations.map((org) => service.listPosts(org, mine)),
        )
        const counts = mine
          ? await Promise.all(
              organizations.map((org) => service.getMyCounts(org.id)),
            )
          : null
        if (!active || current !== generation.current) return
        setState({
          organizations,
          posts: pages.flatMap((page) => page.posts),
          cursors: Object.fromEntries(
            organizations.map((org, i) => [org.id, pages[i].cursor]),
          ),
          counts:
            counts?.reduce(
              (total, value) => ({
                total: total.total + value.total,
                resolved: total.resolved + value.resolved,
              }),
              { total: 0, resolved: 0 },
            ) ?? null,
          version,
        })
        setError('')
      })
      .catch(() => {
        if (active)
          setError(
            'We could not load your posts. Check your connection and community access, then try again.',
          )
      })
    return () => {
      active = false
    }
  }, [user, mine, version])
  async function loadMore() {
    if (!user || !state || busy.current) return
    busy.current = true
    setLoadingMore(true)
    const current = generation.current
    try {
      const service = createPostService(db, user.uid)
      const pending = state.organizations.filter((org) => state.cursors[org.id])
      const pages = await Promise.all(
        pending.map((org) =>
          service.listPosts(org, mine, state.cursors[org.id]),
        ),
      )
      if (current !== generation.current) return
      setState(
        (previous) =>
          previous && {
            ...previous,
            posts: [
              ...new Map(
                [...previous.posts, ...pages.flatMap((page) => page.posts)].map(
                  (post) => [`${post.organizationId}/${post.id}`, post],
                ),
              ).values(),
            ],
            cursors: {
              ...previous.cursors,
              ...Object.fromEntries(
                pending.map((org, i) => [org.id, pages[i].cursor]),
              ),
            },
          },
      )
      setError('')
    } catch {
      if (current === generation.current)
        setError('More posts could not be loaded. Please try again.')
    } finally {
      busy.current = false
      setLoadingMore(false)
    }
  }
  function updatePost(post: Post) {
    setState((previous) => {
      if (!previous) return previous
      const old = previous.posts.find(
        (value) =>
          value.id === post.id && value.organizationId === post.organizationId,
      )
      const delta =
        old && old.resolved !== post.resolved ? (post.resolved ? 1 : -1) : 0
      return {
        ...previous,
        posts: previous.posts.map((value) =>
          value.id === post.id && value.organizationId === post.organizationId
            ? post
            : value,
        ),
        counts: previous.counts
          ? { ...previous.counts, resolved: previous.counts.resolved + delta }
          : null,
      }
    })
  }
  return {
    posts: state?.posts ?? [],
    organizations: state?.organizations ?? [],
    counts: state?.counts,
    loading: (!state || state.version !== version) && !error,
    error,
    loadingMore,
    hasMore: Object.values(state?.cursors ?? {}).some(Boolean),
    loadMore,
    updatePost,
    retry: () => {
      setError('')
      setVersion((value) => value + 1)
    },
  }
}
