
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useProfile } from '../../context/profile'
import { usePostFeed } from '../../hooks/usePostFeed'
import { useOrganization } from '../../context/organization'
import AppShell from '../../components/AppShell'
import Icon from '../../components/Icon'
import PostCollection from '../../components/PostCollection'
import Reveal from '../../components/Reveal'

interface HomeNavigationState {
  selectedOrgId?: string | null
}

export default function Home() {
  const { profile } = useProfile()

  const location = useLocation()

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
        <div>
          <p className="eyebrow mb-2">
            Your community, connected
          </p>

          <h1>
            Welcome back, {profile.displayName.split(' ')[0]}.
          </h1>

          <p>
            Let's help good things find their way home.
          </p>
        </div>
      </div>

      <Reveal>
        <section className="discovery-banner">
          <div className="relative z-10 max-w-md">
            <p className="eyebrow text-[#d4b674]!">
              A little community. A lot of possibility.
            </p>

            <h2 className="mt-4 text-3xl leading-tight text-white sm:text-4xl">
              Lost something?
              <br />
              You're in good company.
            </h2>

            <p className="mt-4 max-w-sm text-sm leading-7 text-white/70">
              From your favorite headphones to the keys you
              swear you just had. Start here.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/report/new?type=lost"
                className="button-gold"
              >
                <Icon name="search" className="size-4" />
                I lost something
              </Link>

              <Link
                to="/report/new?type=found"
                className="button-light"
              >
                <Icon name="plus" className="size-4" />
                I found something
              </Link>
            </div>
          </div>

          <div className="discovery-art" aria-hidden="true">
            <div className="discovery-orbit" />

            <div className="discovery-icon">
              <Icon name="keys" className="size-20" />
            </div>

            <span className="discovery-star">✦</span>

            <span className="discovery-art-label">
              A small post.
              <br />
              A big relief.
            </span>
          </div>
        </section>
      </Reveal>

      <div className="mb-7 mt-12">
        <div>
          <p className="eyebrow mb-2">
            A place to reconnect
          </p>

          <h2 className="text-3xl text-primary">
            {mine
              ? 'My posts'
              : 'Around your community'}
          </h2>
        </div>
      </div>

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
