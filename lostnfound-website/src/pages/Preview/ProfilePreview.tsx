import { useState } from 'react'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import { organizations, posts } from './data/mockData'
import {
  PreviewLayout,
  Stats,
  Badge,
  Modal,
  Notice,
  EmptyState,
} from './components/PreviewUI'

const initialProfile = {
  name: 'Alex Morgan',
  email: 'alex.morgan@example.test',
  phone: '(555) 014-0182',
  bio: 'Student, reader, and believer in small acts of kindness.',
}
export default function ProfilePreview() {
  const [profile, setProfile] = useState(initialProfile)
  const [draft, setDraft] = useState(profile)
  const [editing, setEditing] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [photo, setPhoto] = useState('')
  const [photoDraft, setPhotoDraft] = useState('')
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [notifications, setNotifications] = useState({
    matches: true,
    claims: true,
    digest: false,
  })
  const [savedNotifications, setSavedNotifications] = useState(notifications)
  const [empty, setEmpty] = useState(false)
  const [notice, setNotice] = useState('')
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name[0])
    .join('')
    .toUpperCase()
  const mine = empty ? [] : posts.filter((post) => post.mine)
  return (
    <PreviewLayout
      title="Your corner of the community"
      description="A few details about you, and the connections you have made."
      eyebrow="Profile & Account · Demo account"
      action={
        <button
          className="preview-button secondary"
          onClick={() => setEmpty(!empty)}
        >
          {empty ? 'Restore sample activity' : 'Preview new account'}
        </button>
      }
    >
      {notice && <Notice>{notice}</Notice>}
      <Card className="preview-profile-header">
        <span
          className={`preview-avatar ${photo}`}
          role="img"
          aria-label="Profile picture placeholder"
        >
          {initials}
        </span>
        <div>
          <h2>{profile.name}</h2>
          <p className="preview-muted">{profile.email}</p>
          <p className="preview-muted">
            {empty
              ? 'A new chapter starts here'
              : 'Part of the community since August 2026'}
          </p>
        </div>
        <button
          className="preview-button secondary"
          onClick={() => {
            setPhotoDraft(photo)
            setPhotoOpen(true)
          }}
        >
          Change Photo
        </button>
      </Card>
      <Stats
        items={[
          {
            label: 'Lost posts',
            value: mine.filter((post) => post.type === 'Lost').length,
          },
          {
            label: 'Found posts',
            value: mine.filter((post) => post.type === 'Found').length,
          },
          {
            label: 'Resolved posts',
            value: mine.filter((post) => post.status === 'Resolved').length,
          },
        ]}
      />
      <div className="preview-split">
        <div className="preview-stack">
          <Card className="preview-panel">
            <div className="preview-section-title">
              <h2>Personal information</h2>
              {!editing && (
                <button
                  className="preview-text-button"
                  onClick={() => {
                    setDraft(profile)
                    setEditing(true)
                  }}
                >
                  Edit
                </button>
              )}
            </div>
            {editing ? (
              <form
                className="preview-form"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!draft.name.trim()) return
                  setProfile({ ...draft, name: draft.name.trim() })
                  setEditing(false)
                  setNotice(
                    'Profile changes saved in this demo. Your real account was not changed.',
                  )
                }}
              >
                <FormField
                  label="Full name"
                  id="profile-name"
                  value={draft.name}
                  onChange={(name) => setDraft({ ...draft, name })}
                />
                <FormField
                  label="Email"
                  id="profile-email"
                  type="email"
                  value={draft.email}
                  onChange={(email) => setDraft({ ...draft, email })}
                />
                <FormField
                  label="Phone (optional)"
                  id="profile-phone"
                  type="tel"
                  required={false}
                  value={draft.phone}
                  onChange={(phone) => setDraft({ ...draft, phone })}
                />
                <label className="preview-field">
                  <span>About you (optional)</span>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={draft.bio}
                    onChange={(event) =>
                      setDraft({ ...draft, bio: event.target.value })
                    }
                  />
                </label>
                <div className="preview-actions">
                  <button className="preview-button">Save</button>
                  <button
                    type="button"
                    className="preview-button secondary"
                    onClick={() => {
                      setDraft(profile)
                      setEditing(false)
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <dl className="preview-definition">
                <div>
                  <dt>Full name</dt>
                  <dd>{profile.name}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd className="break-all">{profile.email}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{profile.phone || 'No phone number added'}</dd>
                </div>
                <div>
                  <dt>About you</dt>
                  <dd>
                    {profile.bio || 'Add a little about yourself with Edit.'}
                  </dd>
                </div>
              </dl>
            )}
          </Card>
          <Card className="preview-panel">
            <h2>Organization memberships</h2>
            {empty ? (
              <EmptyState
                title="Make your first connection"
                description="Your organizations and roles will appear here once you join a community."
              />
            ) : (
              organizations
                .filter(
                  (org) =>
                    org.membership === 'Admin' || org.membership === 'Member',
                )
                .map((org) => (
                  <div className="preview-moderation" key={org.id}>
                    <div>
                      <h3>{org.name}</h3>
                      <p className="preview-muted">Active membership</p>
                    </div>
                    <Badge>{org.membership}</Badge>
                  </div>
                ))
            )}
          </Card>
        </div>
        <div className="preview-stack">
          <Card className="preview-panel">
            <h2>Account security</h2>
            <p className="preview-muted">
              Explore a future password-change flow using made-up values. Do not
              enter your real password.
            </p>
            <button
              className="preview-button secondary mt-4"
              onClick={() => {
                setPasswordError('')
                setPasswordOpen(true)
              }}
            >
              Change password
            </button>
          </Card>
          <Card className="preview-panel">
            <h2>Keep me in the loop</h2>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                setSavedNotifications(notifications)
                setNotice('Notification preferences saved for this demo only.')
              }}
            >
              {(
                [
                  {
                    key: 'matches',
                    title: 'Possible item matches',
                    detail: 'A promising connection for your reports.',
                  },
                  {
                    key: 'claims',
                    title: 'Claims & replies',
                    detail: 'Updates when someone reaches out.',
                  },
                  {
                    key: 'digest',
                    title: 'Community digest',
                    detail: 'An occasional look at your communities.',
                  },
                ] as const
              ).map((option) => (
                <label className="preview-check" key={option.key}>
                  <input
                    type="checkbox"
                    checked={notifications[option.key]}
                    onChange={(event) =>
                      setNotifications({
                        ...notifications,
                        [option.key]: event.target.checked,
                      })
                    }
                  />
                  <span>
                    {option.title}
                    <small>{option.detail}</small>
                  </span>
                </label>
              ))}
              <div className="preview-actions">
                <button className="preview-button">Save preferences</button>
                <button
                  type="button"
                  className="preview-text-button"
                  onClick={() => setNotifications(savedNotifications)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </Card>
        </div>
      </div>
      {photoOpen && (
        <Modal
          title="Change your profile placeholder"
          onClose={() => setPhotoOpen(false)}
        >
          <p className="preview-muted">
            Choose a placeholder style for the demo. Photo uploads are a future
            feature.
          </p>
          <div className="preview-photo-options">
            {[
              { color: '', label: 'Navy' },
              { color: 'gold', label: 'Gold' },
              { color: 'sage', label: 'Sage' },
            ].map((option) => (
              <button
                key={option.label}
                aria-label={`${option.label} avatar`}
                aria-pressed={photoDraft === option.color}
                onClick={() => setPhotoDraft(option.color)}
              >
                <span className={`preview-avatar ${option.color}`}>
                  {initials}
                </span>
              </button>
            ))}
          </div>
          <div className="preview-actions">
            <button
              className="preview-button"
              onClick={() => {
                setPhoto(photoDraft)
                setPhotoOpen(false)
                setNotice('Demo profile placeholder updated.')
              }}
            >
              Save photo
            </button>
            <button
              className="preview-button secondary"
              onClick={() => setPhotoOpen(false)}
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}
      {passwordOpen && (
        <Modal
          title="Demo password settings"
          onClose={() => setPasswordOpen(false)}
        >
          <form
            className="preview-form"
            onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              if (form.get('password') !== form.get('confirm')) {
                setPasswordError('The demo passwords do not match.')
                return
              }
              setPasswordOpen(false)
              setNotice(
                'Demo password form validated. Your actual password has not changed.',
              )
            }}
          >
            <p className="preview-muted">
              Use made-up text only. No password is stored or sent.
            </p>
            <label className="preview-field">
              <span>New demo password</span>
              <input
                type="password"
                name="password"
                required
                minLength={8}
                autoComplete="off"
              />
            </label>
            <label className="preview-field">
              <span>Confirm demo password</span>
              <input
                type="password"
                name="confirm"
                required
                minLength={8}
                autoComplete="off"
              />
            </label>
            <p className="preview-muted">
              At least 8 characters for this UI example.
            </p>
            {passwordError && (
              <p role="alert" className="text-red-700">
                {passwordError}
              </p>
            )}
            <div className="preview-actions">
              <button className="preview-button">Validate demo password</button>
              <button
                type="button"
                className="preview-button secondary"
                onClick={() => setPasswordOpen(false)}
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
