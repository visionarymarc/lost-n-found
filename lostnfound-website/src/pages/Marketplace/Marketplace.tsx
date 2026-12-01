import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { useOrganization } from '../../context/organization'
import { db } from '../../firebase/config'
import { createPostService, type PostOrganization } from '../../services/posts'
import {
  categories,
  conditions,
  listMarketplace,
  marketplaceError,
  type ListingCursor,
  type MarketplaceListing,
} from '../../services/marketplace'
import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'

export default function Marketplace() {
  const { user } = useAuth()
  return user ? <MarketplaceFeed key={user.uid} uid={user.uid} /> : null
}
function MarketplaceFeed({ uid }: { uid: string }) {
  const { activeOrganizationId, setActiveOrganizationId } = useOrganization()
  const [organizations, setOrganizations] = useState<PostOrganization[]>([])
  const [orgId, setOrgId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let active = true
    createPostService(db, uid)
      .listOrganizations()
      .then((items) => {
        if (active) {
          setOrganizations(items)
          const preferred = items.find((o) => o.id === activeOrganizationId)
          setOrgId(preferred ? preferred.id : (items[0]?.id || ''))
          setLoading(false)
        }
      })
      .catch((error) => {
        if (active) {
          setError(marketplaceError(error))
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [uid, version, activeOrganizationId])
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">A second chapter</p>
          <h1>Marketplace</h1>
          <p>Give unclaimed found items a new home in your community.</p>
        </div>
        <Link to="/loggedin?author=me" className="button-primary">
          Your found posts
        </Link>
      </div>
      <p className="surface mb-6 p-5 text-sm leading-6 text-muted-foreground">
        Found posts become eligible after 90 days. Choose to sell or donate;
        agree on price and collection privately in chat. No payments are
        processed here.
      </p>
      {loading ? (
        <p role="status">Loading communities…</p>
      ) : error ? (
        <FeedbackState
          error
          title="Communities unavailable"
          description={error}
        >
          <button
            className="button-primary"
            onClick={() => {
              setLoading(true)
              setError('')
              setVersion((v) => v + 1)
            }}
          >
            Try again
          </button>
        </FeedbackState>
      ) : organizations.length === 0 ? (
        <FeedbackState
          title="Join a community first"
          description="Marketplace is available to active members of a community."
        >
          <Link to="/info" className="button-primary">
            My communities
          </Link>
        </FeedbackState>
      ) : (
        <>
          <label className="block mb-5 text-sm font-semibold">
            Community
            <select
              className="filter-select ml-3 max-w-full"
              value={orgId}
              onChange={(event) => {
                setOrgId(event.target.value)
                setActiveOrganizationId(event.target.value)
              }}
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </label>
          {organizations.find((o) => o.id === orgId)?.marketplace_enabled === false ? (
            <FeedbackState
              title="Marketplace Disabled"
              description="Marketplace access has been disabled by the administrators or moderators of this community."
            >
              <Link to="/loggedin" className="button-primary">
                Return to Feed
              </Link>
            </FeedbackState>
          ) : (
            <Listings key={orgId} orgId={orgId} uid={uid} />
          )}
        </>
      )}
    </AppShell>
  )
}
function Listings({ orgId, uid }: { orgId: string; uid: string }) {
  const [items, setItems] = useState<MarketplaceListing[]>([])
  const [cursor, setCursor] = useState<ListingCursor>()
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('all')
  const [category, setCategory] = useState('all')
  const [condition, setCondition] = useState('all')
  const [mine, setMine] = useState(false)
  const busy = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    let active = true
    mounted.current = true
    listMarketplace(orgId)
      .then((page) => {
        if (active) {
          setItems(page.listings)
          setCursor(page.cursor)
          setLoading(false)
        }
      })
      .catch((error) => {
        if (active) {
          setError(marketplaceError(error))
          setLoading(false)
        }
      })
    return () => {
      active = false
      mounted.current = false
    }
  }, [orgId, version])
  async function loadMore() {
    if (busy.current || !cursor) return
    busy.current = true
    setMore(true)
    setError('')
    try {
      const page = await listMarketplace(orgId, cursor)
      if (mounted.current) {
        setItems((previous) => [
          ...new Map(
            [...previous, ...page.listings].map((item) => [item.id, item]),
          ).values(),
        ])
        setCursor(page.cursor)
      }
    } catch (error) {
      if (mounted.current) setError(marketplaceError(error))
    } finally {
      busy.current = false
      if (mounted.current) setMore(false)
    }
  }
  const visible = items.filter(
    (item) =>
      (mine ? item.author_id === uid : item.status === 'available') &&
      (kind === 'all' || kind === item.listing_type) &&
      (category === 'all' || category === item.item_category) &&
      (condition === 'all' || condition === item.condition) &&
      `${item.title} ${item.description}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  return (
    <section aria-label="Marketplace listings">
      <div className="feed-controls">
        <label className="search-field">
          <Icon name="search" />
          <input
            aria-label="Search loaded listings"
            type="search"
            placeholder="Search items…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          <label>
            Type
            <select
              className="filter-select ml-2"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="all">All types</option>
              <option value="sale">For sale</option>
              <option value="donation">Donation · Free</option>
            </select>
          </label>
          <label>
            Category
            <select
              className="filter-select ml-2"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Condition
            <select
              className="filter-select ml-2"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              <option value="all">All conditions</option>
              {conditions.map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll('-', ' ')}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={mine}
              onChange={(e) => setMine(e.target.checked)}
            />
            My listings (including closed)
          </label>
          <button
            className="text-sm font-semibold text-primary"
            onClick={() => {
              setSearch('')
              setKind('all')
              setCategory('all')
              setCondition('all')
              setMine(false)
            }}
          >
            Clear filters
          </button>
          <button
            disabled={loading || more}
            className="text-sm font-semibold text-primary"
            onClick={() => {
              setLoading(true)
              setItems([])
              setError('')
              setVersion((v) => v + 1)
            }}
          >
            Refresh
          </button>
        </div>
      </div>
      <p className="mb-5 text-xs text-muted-foreground" role="status">
        {loading
          ? 'Loading listings…'
          : `${visible.length} listings shown · ${items.length} loaded`}
        . Search and filters cover loaded listings.
      </p>
      {error && (
        <p role="alert" className="notice-error mb-5">
          {error}
        </p>
      )}
      {!loading && !error && !visible.length && (
        <FeedbackState
          title="Nothing here just yet"
          description={
            cursor
              ? 'Try another filter or load more listings.'
              : 'No listings match. Eligible found-post authors can choose to sell or donate here.'
          }
        />
      )}
      {!loading && (
        <div className="post-grid">
          {visible.map((item) => (
            <article className="post-card" key={item.id}>
              <div className="post-visual post-visual-found">
                <span className="status-badge badge-found">
                  {item.listing_type === 'donation'
                    ? 'Donation · Free'
                    : 'For sale'}
                </span>
                <Icon name="bag" className="post-item-icon" />
                <span className="post-category-label">
                  {item.item_category}
                </span>
              </div>
              <div className="p-6">
                <p className="eyebrow mb-2">
                  {item.condition.replaceAll('-', ' ')} · {item.status}
                </p>
                <h2 className="text-2xl text-primary wrap-break-word">
                  <Link to={`/marketplace/${orgId}/${item.id}`}>
                    {item.title}
                  </Link>
                </h2>
                <p className="mt-3 text-sm text-muted-foreground line-clamp-3 wrap-break-word">
                  {item.description}
                </p>
                <p className="mt-4 text-xs text-muted-foreground">
                  {item.listing_type === 'sale'
                    ? 'Price agreed in chat'
                    : 'Shared free with the community'}
                </p>
                <Link
                  className="button-secondary mt-5 w-full"
                  to={`/marketplace/${orgId}/${item.id}`}
                >
                  View listing
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
      {!loading && cursor && (
        <button
          disabled={more}
          className="button-secondary mt-6"
          onClick={() => void loadMore()}
        >
          {more ? 'Loading…' : 'Load more listings'}
        </button>
      )}
    </section>
  )
}
