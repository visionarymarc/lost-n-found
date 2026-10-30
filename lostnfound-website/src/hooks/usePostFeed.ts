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
  mine: boolean
  version: number
}
export function usePostFeed(mine = false) {
  const { user } = useAuth()
  const [state, setState] = useState<FeedState | null>(null)
  const [failure, setFailure] = useState<{ message: string; mine: boolean; version: number } | null>(null)
  const [version, setVersion] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const busy = useRef(false)
  const generation = useRef(0)
  const currentState = state?.mine === mine ? state : null
  const error = failure?.mine === mine && failure.version === version ? failure.message : ''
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
        if (!active || current !== generation.current) return
        setState({
          organizations,
          posts: pages.flatMap((page) => page.posts),
          cursors: Object.fromEntries(
            organizations.map((org, i) => [org.id, pages[i].cursor]),
          ),
          mine,
          version,
        })
        setFailure(null)
      })
      .catch(() => {
        if (active)
          setFailure({ mine, version, message: 'We could not load your posts. Check your connection and community access, then try again.' })
      })
    return () => {
      active = false
    }
  }, [user, mine, version])
  async function loadMore() {
    if (!user || !state || state.mine !== mine || busy.current) return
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
      setFailure(null)
    } catch {
      if (current === generation.current)
        setFailure({ mine, version, message: 'More posts could not be loaded. Please try again.' })
    } finally {
      busy.current = false
      setLoadingMore(false)
    }
  }
  function updatePost(post: Post) {
    setState((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        posts: previous.posts.map((value) =>
          value.id === post.id && value.organizationId === post.organizationId
            ? post
            : value,
        ),
      }
    })
  }
  return {
    posts: currentState?.posts ?? [],
    organizations: currentState?.organizations ?? [],
    loading: (!currentState || currentState.version !== version) && !error,
    error,
    loadingMore,
    hasMore: Object.values(currentState?.cursors ?? {}).some(Boolean),
    loadMore,
    updatePost,
    retry: () => {
      setFailure(null)
      setVersion((value) => value + 1)
    },
  }
}
