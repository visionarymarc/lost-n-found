import { useEffect, useState } from 'react'
import type { usePostFeed } from '../hooks/usePostFeed'
import { db } from '../firebase/config'
import { extractBuilding, listLocations, type OrgLocation } from '../services/locations'
import Icon from './Icon'
import PostCard from './PostCard'
import FeedbackState from './FeedbackState'

interface OrgLocationWithOrg extends OrgLocation {
  organizationId: string
}

export default function PostCollection({
  feed,
  mine = false,
  onMineChange,
  selectedOrganizationId,
  onOrganizationChange,
}: {
  feed: ReturnType<typeof usePostFeed>
  mine?: boolean
  onMineChange?: (mine: boolean) => void
  selectedOrganizationId: string | null
  onOrganizationChange: (organizationId: string | null) => void
}) {
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [category, setCategory] = useState('all')
  const [org, setOrg] = useState('all')
  const [status, setStatus] = useState('all')
  const [locations, setLocations] = useState<OrgLocationWithOrg[]>([])
  const [locationFilter, setLocationFilter] = useState('all')

  useEffect(() => {
    if (!feed.organizations.length) return
    let active = true
    Promise.all(
      feed.organizations.map((o) =>
        listLocations(db, o.id)
          .then((locs) => locs.map((l) => ({ ...l, organizationId: o.id })))
          .catch(() => []),
      ),
    ).then((results) => {
      if (active) {
        setLocations(results.flat())
      }
    })
    return () => {
      active = false
    }
  }, [feed.organizations])

  const availableLocations = org === 'all'
    ? locations
    : locations.filter((loc) => loc.organizationId === org)

  // Identify buildings with a standalone location document
  const standaloneBuildings = new Set(
    availableLocations
      .filter((l) => l.name.trim().toLowerCase() === extractBuilding(l.name).toLowerCase())
      .map((l) => extractBuilding(l.name).toLowerCase()),
  )

  // Add virtual building filter options for buildings that only have specific sub-locations
  const extraBuildingOptions: { id: string; name: string }[] = []
  const seenExtra = new Set<string>()

  for (const loc of availableLocations) {
    const building = extractBuilding(loc.name)
    const buildingLower = building.toLowerCase()
    if (building && !standaloneBuildings.has(buildingLower) && !seenExtra.has(buildingLower)) {
      seenExtra.add(buildingLower)
      extraBuildingOptions.push({
        id: `building:${building}`,
        name: `${building} (Entire building)`,
      })
    }
  }

  const filterOptions = [...extraBuildingOptions, ...availableLocations].sort((a, b) =>
    a.name.localeCompare(b.name),
  )

  const query = search.trim().toLowerCase()
  const posts = feed.posts
 
.filter((post) => {
  if (type !== 'all' && post.item_type !== type) return false
  if (category !== 'all' && post.item_category !== category) return false
  if (org !== 'all' && post.organizationId !== org) return false
  if (status !== 'all' && post.resolved !== (status === 'resolved')) return false

  if (locationFilter !== 'all') {
    const postLocName = (post.item_location || '').trim().toLowerCase()
    const postBuilding = extractBuilding(post.item_location).trim().toLowerCase()

    if (locationFilter.startsWith('building:')) {
      const targetBuilding = locationFilter.slice('building:'.length).trim().toLowerCase()
      const matches =
        postBuilding === targetBuilding ||
        postLocName.startsWith(targetBuilding)
      if (!matches) return false
    } else {
      const selectedLoc = locations.find((l) => l.id === locationFilter)
      if (!selectedLoc) {
        if (postLocName !== locationFilter.toLowerCase()) return false
      } else {
        const filterLocName = selectedLoc.name.trim().toLowerCase()
        const selectedBuilding = extractBuilding(selectedLoc.name).trim().toLowerCase()
        const isBuildingOnly = filterLocName === selectedBuilding

        const isDirectIdMatch = Boolean(post.location_id && post.location_id === selectedLoc.id)
        const isDirectNameMatch = postLocName === filterLocName

        let isBuildingMatch = false
        if (isBuildingOnly && selectedBuilding) {
          if (postBuilding === selectedBuilding) {
            isBuildingMatch = true
          } else if (
            postLocName.startsWith(selectedBuilding) &&
            (postLocName.length === selectedBuilding.length ||
              /[,\s\-_/.]/.test(postLocName[selectedBuilding.length]))
          ) {
            isBuildingMatch = true
          } else if (post.location_id) {
            const postLocDoc = locations.find((l) => l.id === post.location_id)
            if (
              postLocDoc &&
              extractBuilding(postLocDoc.name).trim().toLowerCase() === selectedBuilding
            ) {
              isBuildingMatch = true
            }
          }
        }

        const isPrefixMatch =
          postLocName.startsWith(filterLocName) &&
          (postLocName.length === filterLocName.length ||
            /[,\s\-_/.]/.test(postLocName[filterLocName.length]))

        if (!isDirectIdMatch && !isDirectNameMatch && !isBuildingMatch && !isPrefixMatch) {
          return false
        }
      }
    }
  }

  return `${post.post_title} ${post.post_body} ${post.item_location} ${post.item_category}`
    .toLowerCase()
    .includes(query)
})
.sort(
  (a, b) =>
    (b.creation_date?.toMillis() ?? 0) - (a.creation_date?.toMillis() ?? 0),
)

  const filtered = Boolean(
    search ||
    type !== 'all' ||
    category !== 'all' ||
    org !== 'all' ||
    status !== 'all' ||
    locationFilter !== 'all'||
    mine
  )
  function clear() {
    setSearch('')
    setType('all')
    setCategory('all')
    setStatus('all')
    setLocationFilter('all')
    onMineChange?.(false)
  }
  return (
    <section aria-label={mine ? 'Your posts' : 'Community posts'}>
      <div className="feed-controls">
        <label className="search-field">
          <Icon name="search" />
          <input
            aria-label={
              mine
                ? 'Search your loaded posts'
                : 'Search loaded community posts'
            }
            type="search"
            placeholder="Search items, places, or a little clue…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div
            className="segmented-control"
            role="group"
            aria-label="Item type"
          >
            {['all', 'lost', 'found'].map((value) => (
              <button
                key={value}
                aria-pressed={type === value}
                onClick={() => setType(value)}
              >
                {value === 'all'
                  ? 'All items'
                  : value === 'lost'
                    ? 'Lost'
                    : 'Found'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {feed.organizations.length > 1 && (
              <select
                aria-label="Filter by community"
                className="filter-select max-w-52"
                value={selectedOrganizationId ?? 'all'}
                onChange={(event) =>
                  onOrganizationChange(
                    event.target.value === 'all'
                      ? null
                      : event.target.value,
                  )
                }
              >
                {feed.organizations.map((organization) => (
                  <option
                    key={organization.id}
                    value={organization.id}
                  >
                    {organization.name}
                  </option>
                ))}
              </select>
            )}
            {onMineChange && <select
              aria-label="Filter by author"
              className="filter-select"
              value={mine ? 'mine' : 'all'}
              onChange={(event) => onMineChange(event.target.value === 'mine')}
            >
              <option value="all">All members</option>
              <option value="mine">My posts</option>
            </select>}
            <select
              aria-label="Filter by category"
              className="filter-select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">All categories</option>
              {[
                'electronics',
                'bags',
                'keys',
                'clothing',
                'identification',
                'other',
              ].map((value) => (
                <option key={value} value={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              className="filter-select"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="open">Active</option>
              <option value="resolved">Resolved</option>
            </select>
            {filterOptions.length > 0 && (
              <select
                aria-label="Filter by location"
                className="filter-select max-w-52"
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
              >
                <option value="all">All locations</option>
                {filterOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </select>
            )}
            {feed.organizations.length > 1 && (
              <select
                aria-label="Filter by community"
                className="filter-select max-w-52"
                value={org}
                onChange={(event) => setOrg(event.target.value)}
              >
                <option value="all">All communities</option>
                {feed.organizations.map((value) => (
                  <option key={value.id} value={value.id}>
                    {value.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>
      <div className="mb-5 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <p role="status">
          {feed.loading
            ? 'Finding your posts…'
            : `${posts.length} ${posts.length === 1 ? 'post' : 'posts'} shown${feed.hasMore ? ' · more available below' : ''}`}
        </p>
        <div className="flex gap-4">
          {filtered && (
            <button onClick={clear} className="font-semibold text-primary">
              Clear filters
            </button>
          )}
          {!(feed.error && feed.posts.length === 0) && <button
            onClick={feed.retry}
            disabled={feed.loading || feed.loadingMore}
            className="flex items-center gap-1.5 font-semibold text-primary"
          >
            <Icon name="refresh" className="size-3.5" />
            Refresh
          </button>}
        </div>
      </div>
      {feed.loading ? (
        <div
          className="post-grid"
          role="status"
          aria-label="Loading posts"
        >
          {[1, 2, 3].map((value) => (
            <div key={value} className="skeleton-card">
              <div />
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : feed.error && feed.posts.length === 0 ? (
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
      ) : feed.organizations.length === 0 ? (
        <FeedbackState
          title="Your community is waiting"
          description="Your account needs an active organization membership to see and create posts. Contact your campus or workplace administrator to get connected."
          icon="building"
        />
      ) : posts.length === 0 ? (
        <FeedbackState
          title={
            filtered
              ? 'No matches just yet'
              : mine
                ? 'Your first post starts here'
                : 'A fresh start for your community'
          }
          description={
            filtered
              ? 'Try another keyword or filter. If more posts are available, load them below to widen your search.'
              : mine
                ? 'Lost something? Found something? Share a few details and let your community lend a hand.'
                : 'No items have been posted yet. Be the first to help something find its way home.'
          }
          icon={filtered ? 'search' : 'plus'}
        />
      ) : (
        <div className="post-grid">
          {posts.map((post) => (
            <PostCard
              key={`${post.organizationId}/${post.id}`}
              post={post}
              onUpdate={feed.updatePost}
            />
          ))}
        </div>
      )}
      {feed.error && feed.posts.length > 0 && (
        <p role="alert" className="notice-error mt-5">
          {feed.error}
        </p>
      )}
      {!feed.loading && feed.hasMore && (
        <div className="mt-7 text-center">
          <button
            onClick={feed.loadMore}
            disabled={feed.loadingMore}
            className="button-secondary"
          >
            {feed.loadingMore ? 'Loading…' : 'Load more posts'}
          </button>
        </div>
      )}
    </section>
  )
}
