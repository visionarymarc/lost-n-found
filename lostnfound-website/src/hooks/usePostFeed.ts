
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
  feedOrganizations: PostOrganization[]
  posts: Post[]
  cursors: Record<string, PostCursor | undefined>
  mine: boolean
  selectedOrganizationId: string | null
  allOrganizations: boolean
  version: number
}

interface FeedFailure {
  message: string
  mine: boolean
  selectedOrganizationId: string | null
  allOrganizations: boolean
  version: number
}

export function usePostFeed(
  mine = false,
  selectedOrganizationId: string | null = null,
  allOrganizations = false,
) {
  const { user } = useAuth()

  const [state, setState] = useState<FeedState | null>(null)
  const [failure, setFailure] = useState<FeedFailure | null>(null)
  const [version, setVersion] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)

  const busy = useRef(false)
  const generation = useRef(0)

  const currentState =
    state?.mine === mine &&
      state.selectedOrganizationId === selectedOrganizationId && state.allOrganizations === allOrganizations
      ? state
      : null

  const error =
    failure?.mine === mine &&
      failure.selectedOrganizationId === selectedOrganizationId && failure.allOrganizations === allOrganizations &&
      failure.version === version
      ? failure.message
      : ''

  useEffect(() => {
    if (!user) return

    let active = true
    const current = ++generation.current

    const service = createPostService(db, user.uid)

    service
      .listOrganizations()
      .then(async (organizations) => {
        // Keep the complete organization list for the selector.
        // Filter only the organizations used by the feed.
        const feedOrganizations = selectedOrganizationId
          ? organizations.filter(
            (org) => org.id === selectedOrganizationId,
          )
          : allOrganizations ? organizations : []

        const pages = await Promise.all(
          feedOrganizations.map((org) =>
            service.listPosts(org, mine),
          ),
        )

        if (!active || current !== generation.current) return

        setState({
          organizations,
          feedOrganizations,
          posts: pages.flatMap((page) => page.posts),
          cursors: Object.fromEntries(
            feedOrganizations.map((org, i) => [
              org.id,
              pages[i].cursor,
            ]),
          ),
          mine,
          selectedOrganizationId,
          allOrganizations,
          version,
        })

        setFailure(null)
      })
      .catch(() => {
        if (active && current === generation.current) {
          setFailure({
            mine,
            selectedOrganizationId,
          allOrganizations,
            version,
            message:
              'We could not load your posts. Check your connection and community access, then try again.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [user, mine, selectedOrganizationId, allOrganizations, version])

  async function loadMore() {
    if (
      !user ||
      !currentState ||
      busy.current
    ) {
      return
    }

    busy.current = true
    setLoadingMore(true)

    const current = generation.current

    try {
      const service = createPostService(db, user.uid)

      const pending = currentState.feedOrganizations.filter(
        (org) => currentState.cursors[org.id],
      )

      const pages = await Promise.all(
        pending.map((org) =>
          service.listPosts(
            org,
            mine,
            currentState.cursors[org.id],
          ),
        ),
      )

      if (current !== generation.current) return

      setState((previous) => {
        if (
          !previous ||
          previous.mine !== mine ||
          previous.selectedOrganizationId !==
          selectedOrganizationId
        ) {
          return previous
        }

        return {
          ...previous,
          posts: [
            ...new Map(
              [
                ...previous.posts,
                ...pages.flatMap((page) => page.posts),
              ].map((post) => [
                `${post.organizationId}/${post.id}`,
                post,
              ]),
            ).values(),
          ],
          cursors: {
            ...previous.cursors,
            ...Object.fromEntries(
              pending.map((org, i) => [
                org.id,
                pages[i].cursor,
              ]),
            ),
          },
        }
      })

      setFailure(null)
    } catch {
      if (current === generation.current) {
        setFailure({
          mine,
          selectedOrganizationId,
          allOrganizations,
          version,
          message:
            'More posts could not be loaded. Please try again.',
        })
      }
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
          value.id === post.id &&
            value.organizationId === post.organizationId
            ? post
            : value,
        ),
      }
    })
  }

  return {
    posts: currentState?.posts ?? [],

    // All organizations, not just the selected one.
    organizations: state?.organizations ?? [],

    loading:
      (!currentState ||
        currentState.version !== version) &&
      !error,

    error,
    loadingMore,

    hasMore: Object.values(
      currentState?.cursors ?? {},
    ).some(Boolean),

    loadMore,
    updatePost,

    retry: () => {
      setFailure(null)
      setVersion((value) => value + 1)
    },
  }
}
