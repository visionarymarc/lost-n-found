
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { usePostFeed } from '../../hooks/usePostFeed'
import AppShell from '../../components/AppShell'
import Icon from '../../components/Icon'
import PostCollection from '../../components/PostCollection'

interface HomeNavigationState {
  selectedOrgId?: string | null
}

export default function Home() {
  const location = useLocation()

  const navigationState =
    location.state as HomeNavigationState | null

  const navigationOrgId =
    navigationState?.selectedOrgId ?? null

  const [params, setParams] = useSearchParams()

  const mine = params.get('author') === 'me'

  const [selectedOrganizationId, setSelectedOrganizationId] =
    useState<string | null>(navigationOrgId)

  // Update the selection when navigating to Home
  // with a different organization.
  useEffect(() => {
    setSelectedOrganizationId(navigationOrgId)
  }, [navigationOrgId])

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
      setSelectedOrganizationId(feed.organizations[0].id)
    }
  }, [feed.organizations, selectedOrganizationId])

  return (
    <AppShell>
      <div className="page-heading">
        <h1>Discover</h1>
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
        onOrganizationChange={setSelectedOrganizationId}
      />
    </AppShell>
  )
}
