
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/auth'
import { createOrganizationService } from '../services/organizations'
import type { JoinableOrganization } from '../services/organizations'

interface FeedState {
  organizations: JoinableOrganization[]
  userId: string
  version: number
}

interface FeedFailure {
  userId: string
  version: number
  message: string
}

export function useOrganizationFeed() {
  const { user } = useAuth()

  const [state, setState] = useState<FeedState | null>(null)
  const [failure, setFailure] = useState<FeedFailure | null>(null)
  const [version, setVersion] = useState(0)

  const generation = useRef(0)

  const currentState =
    state?.userId === user?.uid ? state : null

  const error =
    failure &&
    failure.userId === user?.uid &&
    failure.version === version
      ? failure.message
      : ''

  useEffect(() => {
    if (!user) {
      setState(null)
      setFailure(null)
      return
    }

    let active = true
    const current = ++generation.current

    const service = createOrganizationService(user.uid)

    service
      .listJoinableOrganizations()
      .then((organizations) => {
        if (!active || current !== generation.current) return

        setState({
          organizations,
          userId: user.uid,
          version,
        })

        setFailure(null)
      })
      .catch(() => {
        if (active && current === generation.current) {
          setFailure({
            userId: user.uid,
            version,
            message:
              'We could not load available organizations. Check your connection and try again.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [user, version])

  async function joinAnOrganization(organizationUid: string) {
    if (!user) {
      throw new Error('You must be signed in to join an organization.')
    }

    const service = createOrganizationService(user.uid)

    await service.joinAnOrganization(organizationUid)

    setState((previous) => {
      if (!previous || previous.userId !== user.uid) {
        return previous
      }

      return {
        ...previous,
        organizations: previous.organizations.filter(
          (organization) => organization.id !== organizationUid,
        ),
      }
    })
  }

  return {
    organizations: currentState?.organizations ?? [],

    loading: Boolean(
      user &&
      (!currentState || currentState.version !== version) &&
      !error,
    ),

    error,

    joinAnOrganization,

    retry: () => {
      setFailure(null)
      setVersion((value) => value + 1)
    },
  }
}
