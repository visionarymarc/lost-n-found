import { useState } from 'react'
import type { usePostFeed } from '../hooks/usePostFeed'
import Icon from './Icon'
import PostCard from './PostCard'
import FeedbackState from './FeedbackState'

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
  const [status, setStatus] = useState('all')
  const query = search.trim().toLowerCase()
  const posts = feed.posts
    .filter(
      (post) =>
        (type === 'all' || post.item_type === type) &&
        (category === 'all' || post.item_category === category) &&
        (status === 'all' || post.resolved === (status === 'resolved')) &&
        `${post.post_title} ${post.post_body} ${post.item_location} ${post.item_category}`
          .toLowerCase()
          .includes(query),
    )
    .sort(
      (a, b) =>
        (b.creation_date?.toMillis() ?? 0) - (a.creation_date?.toMillis() ?? 0),
    )
  const filtered = Boolean(
    search ||
    type !== 'all' ||
    category !== 'all' ||
    selectedOrganizationId !== null ||
    status !== 'all',
  )
  function clear() {
    setSearch('')
    setType('all')
    setCategory('all')
    onOrganizationChange(null)
    setStatus('all')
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
                <option value="all">All communities</option>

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
          {[1, 2].map((value) => (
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
