import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { db } from '../../firebase/config'
import { filterSearchResults, loadSearchData, type SearchData } from '../../services/search'
import AppShell from '../../components/AppShell'
import Avatar from '../../components/Avatar'
import OrganizationAvatar from '../../components/OrganizationAvatar'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'

const pageSize = 12
type Category = 'all' | 'users' | 'organizations' | 'posts'

function Results({ data, query, memberId }: { data: SearchData; query: string; memberId: string }) {
  const [category, setCategory] = useState<Category>('all')
  const [visible, setVisible] = useState(pageSize)
  const results = filterSearchResults(data, query, memberId)
  const member = data.users.find((user) => user.id === memberId)
  const total = results.users.length + results.organizations.length + results.posts.length
  const categories = [
    { id: 'all', label: 'All', count: total },
    { id: 'users', label: 'Users', count: results.users.length },
    { id: 'organizations', label: 'Organizations', count: results.organizations.length },
    { id: 'posts', label: 'Items', count: results.posts.length },
  ] as const
  const show = (value: Category) => category === 'all' || category === value
  const hasMore = categories.some((item) => item.id !== 'all' && show(item.id) && item.count > visible)

  return (
    <>
      {data.communityError && <p role="alert" className="notice-error mb-6">{data.communityError}</p>}
      {memberId && <div className="surface mb-6 flex items-center gap-4 p-6">
        <Avatar name={member?.displayName ?? 'Community member'} photo={member?.photoURL} />
        <div><h2 className="text-2xl text-primary">{member?.displayName ?? 'Community member'}</h2>
          <p className="mt-1 text-xs text-muted-foreground">Items shared with your communities</p></div>
      </div>}
      {!memberId && <div className="search-filters" role="group" aria-label="Result types">
        {categories.map((item) => <button key={item.id} type="button" aria-pressed={category === item.id}
          onClick={() => { setCategory(item.id); setVisible(pageSize) }}>
          {item.label} <span>{item.count}</span>
        </button>)}
      </div>}
      <p role="status" className="mb-5 text-sm text-muted-foreground">
        {category === 'all' ? total : results[category].length} {(category === 'all' ? total : results[category].length) === 1 ? 'result' : 'results'}{query ? ` for “${query}”` : ''}
      </p>
      {(category === 'all' ? total : results[category].length) === 0 && <FeedbackState
        title="No matches found"
        description={memberId ? 'This member has no matching items in your communities.' : 'Try another name, item description, category, or location.'}
        icon="search"
      />}
      <div className="space-y-8">
        {show('users') && results.users.length > 0 && <section aria-labelledby="search-users">
          <h2 id="search-users" className="mb-3 text-2xl text-primary">Users</h2>
          <ul className="search-result-grid">{results.users.slice(0, visible).map((user) => <li key={user.id}>
            <Link className="search-result" to={`/search?${new URLSearchParams({ member: user.id })}`}>
              <Avatar name={user.displayName} photo={user.photoURL} />
              <span className="min-w-0 flex-1"><strong>{user.displayName}</strong><small>View shared items</small></span>
              <Icon name="chevron" className="size-4 shrink-0" />
            </Link>
          </li>)}</ul>
        </section>}
        {show('organizations') && results.organizations.length > 0 && <section aria-labelledby="search-organizations">
          <h2 id="search-organizations" className="mb-3 text-2xl text-primary">Organizations</h2>
          <ul className="search-result-grid">{results.organizations.slice(0, visible).map((org) => <li key={org.id}>
            <Link className="search-result" to={`/info?${new URLSearchParams({ organization: org.id })}`}>
              <OrganizationAvatar name={org.organization_name} photo={org.logoURL} />
              <span className="min-w-0 flex-1"><strong>{org.organization_name}</strong><small>{org.org_room_number || 'Your community'}</small></span>
              <Icon name="chevron" className="size-4 shrink-0" />
            </Link>
          </li>)}</ul>
        </section>}
        {show('posts') && results.posts.length > 0 && <section aria-labelledby="search-items">
          <h2 id="search-items" className="mb-3 text-2xl text-primary">Items</h2>
          <ul className="space-y-3">{results.posts.slice(0, visible).map((post) => <li key={`${post.organizationId}/${post.id}`}>
            <Link className="search-result" to={`/items/${encodeURIComponent(post.organizationId)}/${encodeURIComponent(post.id)}`}>
              <span className="search-result-icon"><Icon name={post.item_type === 'lost' ? 'search' : 'check'} /></span>
              <span className="min-w-0 flex-1"><strong>{post.post_title}</strong>
                <small>{post.organizationName}{post.item_location ? ' · ' + post.item_location : ''} · {post.resolved ? 'Resolved' : post.item_type === 'lost' ? 'Lost item' : 'Found item'}</small>
                <span className="mt-2 line-clamp-2 text-xs leading-6 text-muted-foreground">{post.post_body}</span>
              </span>
              <Icon name="chevron" className="size-4 shrink-0" />
            </Link>
          </li>)}</ul>
        </section>}
      </div>
      {hasMore && <button className="button-secondary mt-6" onClick={() => setVisible((value) => value + pageSize)}>Show more results</button>}
    </>
  )
}

export default function Search() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const query = (params.get('q') ?? '').trim().slice(0, 200)
  const memberId = params.get('member') ?? ''
  const requested = Boolean(query || memberId)
  const [data, setData] = useState<SearchData | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!user || !requested) return
    const controller = new AbortController()
    loadSearchData(db, user.uid, controller.signal).then((value) => {
      if (!controller.signal.aborted) setData(value)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Search could not be loaded. Check your connection and try again.')
    })
    return () => controller.abort()
  }, [user, requested, version])

  return (
    <AppShell>
      <div className="page-heading"><div>
        <h1>{memberId ? 'Shared items' : 'Search'}</h1>
        <p>Find people by their shared name, plus organizations and items in your communities.</p>
      </div></div>
      {!requested ? <FeedbackState title="What are you looking for?" description="Use the search bar above to find a person, organization, or item." icon="search" />
        : error ? <FeedbackState error title="Search is unavailable" description={error}>
          <button className="button-primary" onClick={() => { setError(''); setData(null); setVersion((value) => value + 1) }}>Try again</button>
        </FeedbackState>
          : !data ? <p role="status" className="surface p-10 text-center text-muted-foreground">Searching people and your communities…</p>
            : <Results key={`${query}/${memberId}`} data={data} query={query} memberId={memberId} />}
    </AppShell>
  )
}
