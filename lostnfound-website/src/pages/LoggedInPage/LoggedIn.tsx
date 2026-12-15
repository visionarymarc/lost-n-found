
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { usePostFeed } from '../../hooks/usePostFeed'
import { useOrganization } from '../../context/organization'
import { useProfile } from '../../context/profile'
import AppShell from '../../components/AppShell'
import Icon from '../../components/Icon'
import PostCollection from '../../components/PostCollection'

interface HomeNavigationState {
  selectedOrgId?: string | null
}

export default function Home() {
  const location = useLocation()
  const { profile, loading: profileLoading } = useProfile()
  const displayName = profile.displayName.trim()
  const greetingName = !profileLoading && displayName !== 'Your profile' ? displayName : ''

  const navigationState =
    location.state as HomeNavigationState | null

  const navigationOrgId =
    navigationState?.selectedOrgId ?? null

  const [params, setParams] = useSearchParams()

  const mine = params.get('author') === 'me'

  const { activeOrganizationId, setActiveOrganizationId } = useOrganization()

  const [selectedOrganizationId, setSelectedOrganizationId] =
    useState<string | null>(navigationOrgId || activeOrganizationId)

  // Update the selection when navigating to Home
  // with a different organization.
  useEffect(() => {
    if (navigationOrgId) {
      setSelectedOrganizationId(navigationOrgId)
      setActiveOrganizationId(navigationOrgId)
    } else if (activeOrganizationId && !selectedOrganizationId) {
      setSelectedOrganizationId(activeOrganizationId)
    }
  }, [navigationOrgId, activeOrganizationId, selectedOrganizationId, setActiveOrganizationId])

  function setMine(value: boolean) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)

        if (value) next.set('author', 'me')
        else next.delete('author')

        return next
      },
      { replace: true },
    )
  }

  const feed = usePostFeed(
    mine,
    selectedOrganizationId,
  )

  useEffect(() => {
    if (
      selectedOrganizationId === null &&
      feed.organizations.length > 0
    ) {
      const firstId = feed.organizations[0].id
      setSelectedOrganizationId(firstId)
      setActiveOrganizationId(firstId)
    }
  }, [feed.organizations, selectedOrganizationId, setActiveOrganizationId])

  return (
    <AppShell>
      <div className="page-heading">
        <h1 className="min-w-0 [overflow-wrap:anywhere]">Welcome back{greetingName ? `, ${greetingName}` : ''}</h1>
        <div className="flex flex-wrap gap-3">
          <Link to="/report/new?type=lost" className="button-primary">
            <Icon name="search" className="size-4" />I lost something
          </Link>
          <Link to="/report/new?type=found" className="button-secondary">
            <Icon name="plus" className="size-4" />I found something
          </Link>
        </div>
      </div>
      <h2 className="mb-5 text-2xl text-primary">{mine ? 'My posts' : 'Community posts'}</h2>

      <PostCollection
        feed={feed}
        mine={mine}
        onMineChange={setMine}
        selectedOrganizationId={selectedOrganizationId}
        onOrganizationChange={(id) => {
          setSelectedOrganizationId(id)
          setActiveOrganizationId(id)
        }}
      />
    </AppShell>
  )
}
