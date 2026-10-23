import { useState } from 'react'
import { posts, categories } from './data/mockData'
import {
  PreviewLayout,
  Search,
  FilterTabs,
  Select,
  PostCard,
  EmptyState,
} from './components/PreviewUI'

export default function ExplorePreview() {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('All')
  const [category, setCategory] = useState('All categories')
  const [status, setStatus] = useState('All statuses')
  const [sort, setSort] = useState('Newest first')
  const visible = posts
    .filter(
      (post) =>
        (type === 'All' || post.type === type) &&
        (category === 'All categories' || post.category === category) &&
        (status === 'All statuses' || post.status === status) &&
        `${post.title} ${post.description} ${post.location} ${post.category} ${post.organization}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'Newest first'
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date),
    )
  const reset = () => {
    setQuery('')
    setType('All')
    setCategory('All categories')
    setStatus('All statuses')
    setSort('Newest first')
  }
  return (
    <PreviewLayout
      title="Explore Lost & Found"
      description="Something missing? Someone in your community might have the answer."
    >
      <div className="preview-hero">
        <div>
          <p className="preview-eyebrow">Small acts. Meaningful connections.</p>
          <h2>
            Let's bring things
            <br />
            back together.
          </h2>
          <p>Browse recent reports from the communities around you.</p>
        </div>
      </div>
      <div className="preview-toolbar">
        <Search value={query} onChange={setQuery} />
        <FilterTabs value={type} onChange={setType} />
        <Select
          label="Category"
          value={category}
          onChange={setCategory}
          options={['All categories', ...categories]}
        />
        <Select
          label="Status"
          value={status}
          onChange={setStatus}
          options={['All statuses', 'Open', 'Resolved', 'Archived']}
        />
        <Select
          label="Sort by"
          value={sort}
          onChange={setSort}
          options={['Newest first', 'Oldest first']}
        />
        <button className="preview-text-button" onClick={reset}>
          Reset filters
        </button>
      </div>
      <div className="preview-section-title">
        <h2>From your community</h2>
        <span role="status">{visible.length} matching reports</span>
      </div>
      {visible.length ? (
        <div className="preview-grid">
          {visible.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No matching items"
          description="Try a different keyword or widen your filters. Your community is still here to help."
          onReset={reset}
        />
      )}
    </PreviewLayout>
  )
}
