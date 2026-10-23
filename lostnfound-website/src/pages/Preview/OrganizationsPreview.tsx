import { useState } from 'react'
import Card from '../../components/Card'
import FeedIcon from '../LoggedInPage/components/FeedIcon'
import {
  organizations as initialOrganizations,
  type Organization,
} from './data/mockData'
import {
  PreviewLayout,
  Search,
  Badge,
  EmptyState,
  Notice,
} from './components/PreviewUI'

export default function OrganizationsPreview() {
  const [organizations, setOrganizations] = useState(initialOrganizations)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [empty, setEmpty] = useState(false)
  const source = empty
    ? organizations.map((org) => ({
        ...org,
        membership: 'Not joined' as const,
      }))
    : organizations
  const visible = source.filter((org) =>
    `${org.name} ${org.description}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const mine = visible.filter(
    (org) => org.membership === 'Member' || org.membership === 'Admin',
  )
  const discover = visible.filter(
    (org) => org.membership !== 'Member' && org.membership !== 'Admin',
  )
  function join(org: Organization) {
    setOrganizations(
      source.map((item) =>
        item.id === org.id
          ? {
              ...item,
              membership: org.access === 'Public' ? 'Member' : 'Requested',
              members: item.members + (org.access === 'Public' ? 1 : 0),
            }
          : item,
      ),
    )
    setEmpty(false)
    setNotice(
      org.access === 'Public'
        ? `You joined ${org.name} in this demo.`
        : `Demo access request for ${org.name} is pending. No administrator was contacted.`,
    )
  }
  const card = (org: Organization) => (
    <Card key={org.id} className="preview-panel preview-org-card">
      <div className="preview-org-icon">
        <FeedIcon name="building" className="size-6" />
      </div>
      <div className="preview-row">
        <Badge>{org.access}</Badge>
        <Badge>{org.membership}</Badge>
      </div>
      <h3>{org.name}</h3>
      <p>{org.description}</p>
      <p>{org.members} community members</p>
      {org.membership === 'Not joined' && (
        <button className="preview-button mt-5" onClick={() => join(org)}>
          {org.access === 'Public' ? 'Join Organization' : 'Request Access'}
        </button>
      )}
      {org.membership === 'Requested' && (
        <div className="preview-actions">
          <button className="preview-button secondary" disabled>
            Request pending
          </button>
          <button
            className="preview-text-button"
            onClick={() => {
              setOrganizations(
                organizations.map((item) =>
                  item.id === org.id
                    ? { ...item, membership: 'Not joined' }
                    : item,
                ),
              )
              setNotice('Demo access request cancelled.')
            }}
          >
            Cancel request
          </button>
        </div>
      )}
    </Card>
  )
  return (
    <PreviewLayout
      title="Find your community"
      description="A familiar place. A shared purpose. Good people looking out for one another."
      action={
        <button
          className="preview-button secondary"
          onClick={() => setEmpty(!empty)}
        >
          {empty ? 'Restore memberships' : 'Preview no memberships'}
        </button>
      }
    >
      <div className="preview-toolbar">
        <Search
          label="Search organizations"
          placeholder="Search organizations or communities…"
          value={query}
          onChange={setQuery}
        />
      </div>
      {notice && <Notice>{notice}</Notice>}
      <section>
        <div className="preview-section-title">
          <h2>Your organizations</h2>
          <span>{mine.length} memberships shown</span>
        </div>
        {mine.length ? (
          <div className="preview-grid two">{mine.map(card)}</div>
        ) : (
          <EmptyState
            title="Your community is waiting"
            description={
              query
                ? 'No memberships match your search. Try another organization name.'
                : 'Join a community below to see your memberships here.'
            }
          />
        )}
      </section>
      <section>
        <div className="preview-section-title">
          <h2>Discover a place to belong</h2>
          <span role="status">{discover.length} organizations</span>
        </div>
        {discover.length ? (
          <div className="preview-grid two">{discover.map(card)}</div>
        ) : (
          <EmptyState
            title="No more organizations in this view"
            description="Try another search, or explore your current memberships above."
            onReset={() => setQuery('')}
          />
        )}
      </section>
    </PreviewLayout>
  )
}
