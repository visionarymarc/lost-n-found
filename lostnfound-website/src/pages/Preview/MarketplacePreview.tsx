import { useState } from 'react'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import {
  listings as initialListings,
  categories,
  type Listing,
} from './data/mockData'
import {
  PreviewLayout,
  Search,
  FilterTabs,
  Select,
  Badge,
  ItemArt,
  EmptyState,
  Modal,
  Notice,
} from './components/PreviewUI'

export default function MarketplacePreview() {
  const [listings, setListings] = useState(initialListings)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All categories')
  const [kind, setKind] = useState('All')
  const [detail, setDetail] = useState<Listing | null>(null)
  const [interested, setInterested] = useState<string[]>([])
  const [donating, setDonating] = useState(false)
  const [donation, setDonation] = useState({
    title: '',
    description: '',
    category: 'Bags',
    location: '',
  })
  const [notice, setNotice] = useState('')
  const visible = listings.filter(
    (item) =>
      (kind === 'All' || item.kind === kind) &&
      (category === 'All categories' || item.category === category) &&
      `${item.title} ${item.description} ${item.location}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  function expressInterest(item: Listing) {
    setInterested([...interested, item.id])
    setNotice(
      `Interest in “${item.title}” recorded in this demo. No reservation, transaction, or transfer was created.`,
    )
  }
  return (
    <PreviewLayout
      title="Good things deserve a second chapter."
      description="Explore a future space for donated and unclaimed items, shared with care."
      eyebrow="Future feature · Marketplace & Donations"
      action={
        <button className="preview-button" onClick={() => setDonating(true)}>
          + Donate Item
        </button>
      }
    >
      <div className="preview-notice">
        Concept listings only. No payments, real transactions, or ownership
        transfers. Unclaimed-item eligibility would require an organization’s
        policy review in a future implementation.
      </div>
      <div className="preview-toolbar">
        <Search
          value={query}
          onChange={setQuery}
          placeholder="Find something useful…"
        />
        <FilterTabs
          value={kind}
          onChange={setKind}
          options={['All', 'Donated', 'Unclaimed']}
          label="Listing source"
        />
        <Select
          label="Category"
          value={category}
          onChange={setCategory}
          options={['All categories', ...categories]}
        />
      </div>
      {notice && <Notice>{notice}</Notice>}
      <div className="preview-section-title">
        <h2>A new beginning</h2>
        <span role="status">{visible.length} items to explore</span>
      </div>
      {visible.length ? (
        <div className="preview-grid">
          {visible.map((item) => (
            <Card className="preview-post-card" key={item.id}>
              <ItemArt
                icon={item.icon}
                label={item.title}
                warm={item.kind === 'Donated'}
              />
              <div className="preview-card-body">
                <div className="preview-row">
                  <Badge>{item.kind}</Badge>
                  <Badge>{item.category}</Badge>
                </div>
                <h2>{item.title}</h2>
                <p className="preview-clamp">{item.description}</p>
                <p>{item.location}</p>
                <div className="preview-actions">
                  <button
                    className="preview-button secondary"
                    onClick={() => setDetail(item)}
                  >
                    View Details
                  </button>
                  <button
                    className="preview-text-button"
                    disabled={interested.includes(item.id)}
                    onClick={() => expressInterest(item)}
                  >
                    {interested.includes(item.id)
                      ? 'Interest recorded'
                      : 'Express Interest'}
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nothing matches just yet"
          description="Try a broader search or another category to discover the sample listings."
          onReset={() => {
            setQuery('')
            setCategory('All categories')
            setKind('All')
          }}
        />
      )}
      {detail && (
        <Modal title={detail.title} onClose={() => setDetail(null)}>
          <ItemArt icon={detail.icon} label={detail.title} />
          <div className="preview-row mt-4">
            <Badge>{detail.kind}</Badge>
            <Badge>{detail.category}</Badge>
          </div>
          <p className="preview-prose mt-4">{detail.description}</p>
          <p className="preview-muted mt-4">
            Example collection location: {detail.location}
          </p>
          <div className="preview-actions">
            <button
              className="preview-button"
              disabled={interested.includes(detail.id)}
              onClick={() => expressInterest(detail)}
            >
              {interested.includes(detail.id)
                ? 'Interest recorded'
                : 'Express Interest'}
            </button>
            <button
              className="preview-button secondary"
              onClick={() => setDetail(null)}
            >
              Close
            </button>
          </div>
          {interested.includes(detail.id) && (
            <Notice>Demo interest recorded. No one was contacted.</Notice>
          )}
        </Modal>
      )}
      {donating && (
        <Modal
          title="Give something a new beginning"
          onClose={() => setDonating(false)}
        >
          <form
            className="preview-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (
                ![
                  donation.title,
                  donation.description,
                  donation.location,
                ].every((value) => value.trim())
              )
                return
              setListings([
                {
                  ...donation,
                  id: `donation-${Date.now()}`,
                  kind: 'Donated',
                  icon:
                    donation.category === 'Electronics'
                      ? 'headphones'
                      : donation.category === 'Keys'
                        ? 'keys'
                        : 'bag',
                },
                ...listings,
              ])
              setDonating(false)
              setDonation({
                title: '',
                description: '',
                category: 'Bags',
                location: '',
              })
              setQuery('')
              setKind('All')
              setCategory('All categories')
              setNotice(
                'Your demo donation was added to the sample listings. Nothing was actually donated or transferred.',
              )
            }}
          >
            <FormField
              id="donation-title"
              label="Item title"
              value={donation.title}
              onChange={(title) => setDonation({ ...donation, title })}
            />
            <Select
              label="Category"
              value={donation.category}
              onChange={(category) => setDonation({ ...donation, category })}
              options={categories}
            />
            <label className="preview-field">
              <span>Description and condition</span>
              <textarea
                required
                rows={4}
                value={donation.description}
                onChange={(event) =>
                  setDonation({ ...donation, description: event.target.value })
                }
              />
            </label>
            <FormField
              id="donation-location"
              label="Example collection location"
              value={donation.location}
              onChange={(location) => setDonation({ ...donation, location })}
            />
            <div className="preview-actions">
              <button className="preview-button">Add demo donation</button>
              <button
                type="button"
                className="preview-button secondary"
                onClick={() => setDonating(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PreviewLayout>
  )
}
