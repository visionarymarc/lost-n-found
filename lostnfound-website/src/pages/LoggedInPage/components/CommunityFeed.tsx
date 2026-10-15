import { useState } from 'react'
import FeedIcon from './FeedIcon'

// Design examples only. These are not reports from Firebase.
const samplePosts = [
  {
    id: 1, type: 'Found', title: 'A pair of headphones, waiting for their person.',
    description: 'Found a pair of over-ear headphones near the library study tables. A little music is missing from someone’s day.',
    author: 'Maya R.', initials: 'MR', location: 'Library', category: 'Electronics', icon: 'headphones',
  },
  {
    id: 2, type: 'Lost', title: 'Has anyone seen a set of keys?',
    description: 'Last seen around the student center. There’s a small keychain attached that I can describe. Thanks for keeping an eye out!',
    author: 'Jordan L.', initials: 'JL', location: 'Student center', category: 'Keys', icon: 'keys',
  },
  {
    id: 3, type: 'Found', title: 'One backpack. Hopefully one happy reunion.',
    description: 'Spotted a backpack on a bench by the main entrance. If you’re missing yours, check with the lost and found office.',
    author: 'Alex M.', initials: 'AM', location: 'Main entrance', category: 'Bags', icon: 'bag',
  },
] as const

const filters = ['All items', 'Lost', 'Found'] as const

export default function CommunityFeed() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All items')
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const posts = samplePosts.filter(post =>
    (filter === 'All items' || post.type === filter)
    && `${post.title} ${post.description} ${post.location} ${post.category}`.toLowerCase().includes(search),
  )

  return (
    <section aria-labelledby="feed-title" className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="px-5 pt-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="feed-title" className="text-2xl text-primary">Community feed</h2>
          <span className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">Preview</span>
        </div>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">Sample posts for a little look at what's ahead. These aren't real reports.</p>
        <label className="relative mt-5 block">
          <span className="sr-only">Search sample items</span>
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground"><FeedIcon name="search" className="size-4" /></span>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search items, places, or keywords" className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-2 focus:outline-primary" />
        </label>
        <div className="mt-4 flex gap-5" role="group" aria-label="Filter sample reports">
          {filters.map(option => (
            <button key={option} onClick={() => setFilter(option)} aria-pressed={filter === option} className={`border-b-2 px-1 py-3 text-sm transition-colors focus-visible:rounded-t focus-visible:outline-2 focus-visible:outline-primary ${filter === option ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted-foreground hover:text-primary'}`}>
              {option === 'All items' ? option : `${option} items`}
            </button>
          ))}
        </div>
      </div>

      <p role="status" className="sr-only">{posts.length} sample {posts.length === 1 ? 'report' : 'reports'} shown</p>
      <div className="divide-y divide-border border-t border-border">
        {posts.map(post => (
          <article key={post.id} className="px-5 py-6 sm:px-6">
            <div className="flex items-center gap-3">
              <span className={`grid size-10 shrink-0 place-items-center rounded-full text-xs font-semibold ${post.type === 'Lost' ? 'bg-[#fbf1dc] text-[#805710]' : 'bg-secondary text-primary'}`} aria-hidden="true">{post.initials}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{post.author}</p>
                <p className="text-xs text-muted-foreground">Example report</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${post.type === 'Lost' ? 'bg-[#fbf1dc] text-[#805710]' : 'bg-secondary text-primary'}`}>{post.type}</span>
            </div>
            <h3 className="mt-4 text-xl leading-snug">{post.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{post.description}</p>
            <div className={`mt-4 flex items-center gap-4 rounded-xl px-4 py-4 ${post.type === 'Lost' ? 'bg-[#fcf8ef]' : 'bg-background'}`}>
              <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-border bg-white text-primary"><FeedIcon name={post.icon} className="size-7" /></span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">{post.category}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><FeedIcon name="pin" className="size-3.5 shrink-0" />{post.location}</p>
              </div>
            </div>
          </article>
        ))}
        {posts.length === 0 && (
          <div className="px-5 py-12 text-center">
            <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-secondary text-primary"><FeedIcon name="search" /></span>
            <h3 className="text-xl text-primary">No matching sample items</h3>
            <p className="mt-2 text-sm text-muted-foreground">Try another keyword or browse all the examples.</p>
            <button onClick={() => { setQuery(''); setFilter('All items') }} className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-[#152f70] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Clear filters</button>
          </div>
        )}
      </div>
      <p className="border-t border-border bg-background/60 px-5 py-4 text-center text-xs text-muted-foreground">You're all caught up on the preview.</p>
    </section>
  )
}
