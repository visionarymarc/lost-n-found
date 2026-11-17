import { useState } from 'react'
import type { useOrganizationFeed } from '../hooks/useOrganizationFeed'
import Icon from './Icon'
import FeedbackState from './FeedbackState'
import OrganizationListCard from './OrganizationListCard'

export default function OrganizationList({
  feed,
  onJoinSuccess,
}: {
  feed: ReturnType<typeof useOrganizationFeed>
  onJoinSuccess?: () => void
}) {
  const [search, setSearch] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState('')

  const query = search.trim().toLowerCase()

  const organizations = feed.organizations.filter((org) =>
    org.name.toLowerCase().includes(query),
  )

  const filtered = Boolean(query)

  async function handleJoin(organizationId: string) {
    if (joining) return

    setJoining(true)
    setJoinError('')

    try {
      await feed.joinAnOrganization(organizationId)
      onJoinSuccess?.()
    } catch {
      setJoinError(
        'Could not join this organization. Please try again.',
      )
    } finally {
      setJoining(false)
    }
  }

  return (
    <section aria-label="Organizations available to join">
      {joining ? (
        <div
          className="flex min-h-64 flex-col items-center justify-center gap-4"
          role="status"
          aria-live="polite"
        >
          <div className="relative w-14 h-14 mb-6" aria-hidden="true">
            <div className="absolute inset-0 rounded-full border-4 border-secondary" />
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            Joining organization...
          </p>
          <p className="text-xs text-muted-foreground">
            Please wait while we set up your membership.
          </p>
        </div>
      ) : (
        <>
          <div className="feed-controls">
            <label className="search-field">
              <Icon name="search" />
              <input
                aria-label="Search available organizations"
                type="search"
                placeholder="Search organizations..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          <div className="mb-5 flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <p role="status">
              {feed.loading
                ? 'Finding organizations...'
                : `${organizations.length} ${organizations.length === 1
                  ? 'organization'
                  : 'organizations'
                } available to join`}
            </p>

            {!(feed.error && feed.organizations.length === 0) && (
              <button
                onClick={feed.retry}
                disabled={feed.loading}
                className="flex items-center gap-1.5 font-semibold text-primary"
              >
                <Icon name="refresh" className="size-3.5" />
                Refresh
              </button>
            )}
          </div>

          {feed.loading ? (
            <div
              className="post-grid"
              role="status"
              aria-label="Loading organizations"
            >
              {[1, 2].map((value) => (
                <div key={value} className="skeleton-card">
                  <div />
                  <span />
                  <span />
                  <span />
                </div>
              ))}
            </div>
          ) : feed.error && feed.organizations.length === 0 ? (
            <FeedbackState
              error
              title="Let's try that again"
              description={feed.error}
              icon="refresh"
            >
              <button onClick={feed.retry} className="button-primary">
                Try again
              </button>
            </FeedbackState>
          ) : organizations.length === 0 ? (
            <FeedbackState
              title={
                filtered
                  ? 'No organizations found'
                  : 'No organizations available'
              }
              description={
                filtered
                  ? 'Try another search term.'
                  : 'There are currently no public organizations available for your account to join. Check back later.'
              }
              icon={filtered ? 'search' : 'building'}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {organizations.map((organization) => (
                <OrganizationListCard
                  key={organization.id}
                  organization={organization}
                  onJoin={handleJoin}
                />
              ))}
            </div>
          )}
        </>
      )}

      {joinError && (
        <p role="alert" className="notice-error mt-5">
          {joinError}
        </p>
      )}

      {feed.error && feed.organizations.length > 0 && (
        <p role="alert" className="notice-error mt-5">
          {feed.error}
        </p>
      )}
    </section>
  )
}