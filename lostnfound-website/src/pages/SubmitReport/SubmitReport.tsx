import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import AppShell from '../../components/AppShell'
import Icon from '../../components/Icon'
import PostImagePicker from '../../components/PostImagePicker'
import { useAuth } from '../../context/auth'
import { db, storage } from '../../firebase/config'
import { createPostService, type PostOrganization } from '../../services/posts'
import { uploadPostMedia } from '../../services/postMedia'
import type { PostMedia } from '../../services/postMediaTypes'
import { listLocations, type OrgLocation } from '../../services/locations'
import type { ItemCategory } from '../../services/lostFound'

const categories: { value: ItemCategory; label: string }[] = [
  { value: 'electronics', label: 'Electronics' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'keys', label: 'Keys' },
  { value: 'bags', label: 'Bags' },
  { value: 'identification', label: 'Identification' },
  { value: 'other', label: 'Other' },
]
const controlClass =
  'w-full rounded-(--radius) border border-border bg-card px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring'

export default function SubmitReport() {
  const { user, loading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const type = searchParams.get('type') === 'found' ? 'found' : 'lost'
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    occurredAt: '',
    organizationId: '',
  })
  const [error, setError] = useState('')
  const [checked, setChecked] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [saveAttempted, setSaveAttempted] = useState(false)
  const mediaId = useRef(crypto.randomUUID())
  const uploaded = useRef<{ organizationId: string; media: PostMedia } | null>(null)

  const [organizations, setOrganizations] = useState<PostOrganization[]>([])
  const [orgLoading, setOrgLoading] = useState(true)
  const [orgError, setOrgError] = useState('')
  const [locations, setLocations] = useState<OrgLocation[]>([])
  const [locationsLoading, setLocationsLoading] = useState(false)
  const [selectedLocationId, setSelectedLocationId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [retry, setRetry] = useState(0)
  const inFlight = useRef(false)
  const [postId] = useState(() => crypto.randomUUID())

  useEffect(() => {
    if (!user) return
    let active = true
    createPostService(db, user.uid)
      .listOrganizations()
      .then((result) => {
        if (active) {
          setOrganizations(result)
          setOrgLoading(false)
          if (result.length === 1)
            setForm((previous) => ({
              ...previous,
              organizationId: previous.organizationId || result[0].id,
            }))
        }
      })
      .catch(() => {
        if (active) {
          setOrgError('Could not load your organizations. Please retry.')
          setOrgLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [user, retry])

  useEffect(() => {
    if (!form.organizationId) {
      return
    }
    let active = true
    listLocations(db, form.organizationId)
      .then((result) => {
        if (active) {
          setLocations(result)
          setLocationsLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setLocations([])
          setLocationsLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [form.organizationId])

  function update(field: keyof typeof form, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setError('')
    setChecked(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current || checked || !user) return
    setError('')
    setChecked(false)
    if (!organizations.some((org) => org.id === form.organizationId)) {
      setError('Choose an organization.')
      return
    }
    for (const [field, label, max] of [
      ['title', 'Title', 120],
      ['description', 'Description', 2000],
      ['location', 'Location', 200],
    ] as const) {
      if (!form[field].trim() || form[field].trim().length > max) {
        setError(`${label} must contain 1–${max} characters.`)
        return
      }
    }
    const occurredAt = new Date(form.occurredAt)
    if (
      !Number.isFinite(occurredAt.getTime()) ||
      occurredAt.getTime() > Date.now()
    ) {
      setError('Choose a valid date that is today or earlier.')
      return
    }
    if (!categories.some((category) => category.value === form.category)) {
      setError('Choose a category.')
      return
    }
    const isManaged = Boolean(
      selectedLocationId &&
      selectedLocationId !== '__custom__' &&
      locations.some((loc) => loc.id === selectedLocationId && loc.name === form.location),
    )
    inFlight.current = true
    setSubmitting(true)
    try {
      let media: PostMedia[] = []
      if (selectedFile) {
        if (!uploaded.current || uploaded.current.organizationId !== form.organizationId) {
          setUploadProgress(0)
          const attachment = await uploadPostMedia(storage, {
            organizationId: form.organizationId, userId: user.uid, postId,
            mediaId: mediaId.current, file: selectedFile, onProgress: setUploadProgress,
          })
          uploaded.current = { organizationId: form.organizationId, media: attachment }
        }
        media = [uploaded.current.media]
      }
      setUploadProgress(null)
      setSaveAttempted(true)
      await createPostService(db, user.uid).createPost(
        form.organizationId,
        {
          type,
          title: form.title,
          description: form.description,
          category: form.category as ItemCategory,
          location: form.location,
          occurredAt,
          locationId: isManaged ? selectedLocationId : undefined,
        },
        postId,
        media,
      )
      setChecked(true)
    } catch (error) {
      const code = (error as { code?: string }).code
      const rejected = ['functions/invalid-argument', 'functions/permission-denied', 'functions/unauthenticated'].includes(code ?? '')
      if (rejected) setSaveAttempted(false)
      setError(
        rejected && error instanceof Error ? error.message :
          'The post could not be confirmed. Check your connection and retry. Retrying this submission will not create a duplicate.',
      )
      console.error('Error creating post:', error)
    } finally {
      setUploadProgress(null)
      inFlight.current = false
      setSubmitting(false)
    }
  }

  if (loading)
    return (
      <main
        className="grid min-h-screen place-items-center text-muted-foreground"
        role="status"
      >
        Loading post form…
      </main>
    )
  if (!user) return <Navigate to="/login" replace />

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow mb-2">A small post. A big difference.</p>
        <h1 className="text-3xl text-primary">Post a {type} item</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Share a few details to help reconnect an item with its owner.
        </p>
        <Card className="mt-6 p-5 sm:p-8">
          <p
            id="post-preview-note"
            className="mb-6 flex gap-3 rounded-lg bg-secondary p-4 text-sm leading-6 text-primary"
          >
            <Icon name="shield" className="mt-1 size-5" />
            Choose your community and share a few helpful details. Keep one
            distinguishing detail private to verify the owner. Text fields are
            required; an image or video is optional.
          </p>
          <form
            onSubmit={handleSubmit}
            aria-describedby="post-preview-note"
            className="flex flex-col gap-5"
          >
            <fieldset
              disabled={submitting || checked}
              className="flex flex-col gap-5"
            >
              <fieldset disabled={saveAttempted} className="contents">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Post type</legend>
                <div className="flex flex-wrap gap-4">
                  {(['lost', 'found'] as const).map((option) => (
                    <label
                      key={option}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-4 py-3 text-sm"
                    >
                      <input
                        type="radio"
                        name="post-type"
                        value={option}
                        checked={type === option}
                        onChange={() => {
                          setSearchParams(
                            (previous) => {
                              const next = new URLSearchParams(previous)
                              next.set('type', option)
                              return next
                            },
                            { replace: true },
                          )
                          setChecked(false)
                          setError('')
                        }}
                        className="accent-primary"
                      />
                      {option === 'lost'
                        ? 'I lost something'
                        : 'I found something'}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="post-organization"
                  className="text-sm font-medium"
                >
                  Organization
                </label>
                <select
                  id="post-organization"
                  required
                  disabled={orgLoading || !!orgError}
                  value={form.organizationId}
                  onChange={(event) => {
                    const newOrgId = event.target.value
                    update('organizationId', newOrgId)
                    setSelectedLocationId('')
                    update('location', '')
                  }}
                  className={controlClass}
                  aria-describedby="organization-help"
                >
                  <option value="" disabled>
                    {orgLoading
                      ? 'Loading organizations…'
                      : 'Select an organization'}
                  </option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
                <p
                  id="organization-help"
                  className="text-sm text-muted-foreground"
                >
                  Choose an organization where you are an active member.
                </p>
                {orgError && (
                  <div role="alert" className="text-sm text-red-700">
                    {orgError}{' '}
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        setOrgError('')
                        setOrgLoading(true)
                        setRetry((value) => value + 1)
                      }}
                    >
                      Retry
                    </button>
                  </div>
                )}
                {!orgLoading && !orgError && organizations.length === 0 && (
                  <p role="status" className="text-sm text-muted-foreground">
                    You have no eligible organizations. Join an organization or
                    contact its administrator before posting.
                  </p>
                )}
              </div>
              <FormField
                id="post-title"
                label="Item title"
                placeholder="e.g. Blue backpack"
                value={form.title}
                onChange={(value) => update('title', value)}
              />
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="post-description"
                  className="text-sm font-medium"
                >
                  Description
                </label>
                <textarea
                  id="post-description"
                  required
                  rows={5}
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) =>
                    update('description', event.target.value)
                  }
                  placeholder="Describe the item. Keep a unique detail private to help verify ownership."
                  className={controlClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="post-category" className="text-sm font-medium">
                  Category
                </label>
                <select
                  id="post-category"
                  required
                  value={form.category}
                  onChange={(event) => update('category', event.target.value)}
                  className={controlClass}
                >
                  <option value="" disabled>
                    Select a category
                  </option>
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
              {locations.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="post-location-select"
                    className="text-sm font-medium"
                  >
                    {type === 'lost' ? 'Last seen location' : 'Found location'}
                  </label>
                  <select
                    id="post-location-select"
                    value={selectedLocationId}
                    onChange={(event) => {
                      const val = event.target.value
                      setSelectedLocationId(val)
                      if (val === '__custom__') {
                        update('location', '')
                      } else if (val) {
                        const matched = locations.find((l) => l.id === val)
                        if (matched) update('location', matched.name)
                      } else {
                        update('location', '')
                      }
                    }}
                    className={controlClass}
                  >
                    <option value="">
                      {locationsLoading
                        ? 'Loading locations…'
                        : 'Select an organization location'}
                    </option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                    <option value="__custom__">
                      Other / Enter custom location…
                    </option>
                  </select>

                  {selectedLocationId === '__custom__' ? (
                    <div className="mt-1">
                      <FormField
                        id="post-location-custom"
                        label="Custom location details"
                        placeholder="e.g. Near west entrance, second bench"
                        value={form.location}
                        onChange={(value) => update('location', value)}
                      />
                    </div>
                  ) : selectedLocationId ? (
                    <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 px-3.5 py-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Icon name="pin" className="size-3.5 text-primary" />
                        Selected location:{' '}
                        <strong className="text-foreground">{form.location}</strong>
                      </span>
                      <button
                        type="button"
                        className="font-medium text-primary underline hover:opacity-80"
                        onClick={() => {
                          setSelectedLocationId('__custom__')
                          update('location', '')
                        }}
                      >
                        Enter custom instead
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Pick a location added by your community leaders, or choose &ldquo;Other&rdquo; to type your own.
                    </p>
                  )}
                </div>
              ) : (
                <FormField
                  id="post-location"
                  label={
                    type === 'lost' ? 'Last seen location' : 'Found location'
                  }
                  placeholder="e.g. Library, second floor"
                  value={form.location}
                  onChange={(value) => update('location', value)}
                />
              )}
              <FormField
                id="post-date"
                label={type === 'lost' ? 'Date & time lost' : 'Date & time found'}
                type="datetime-local"
                value={form.occurredAt}
                onChange={(value) => update('occurredAt', value)}
              />
              <PostImagePicker file={selectedFile} onChange={(file) => {
                setSelectedFile(file)
                mediaId.current = crypto.randomUUID()
                uploaded.current = null
                setError('')
              }} />
              </fieldset>
              {saveAttempted && !checked && <p className="text-sm text-muted-foreground">Your submission is kept unchanged so retrying cannot create a duplicate post.</p>}
              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
              {checked && (
                <p role="status" className="notice-success">
                  Your post is live in your community. One step closer to a
                  happy reunion.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={
                    orgLoading ||
                    !!orgError ||
                    !form.organizationId ||
                    submitting ||
                    checked
                  }
                  className="disabled:opacity-50 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  {submitting ? (uploadProgress !== null ? `Uploading… ${uploadProgress}%` : 'Posting…') : checked ? 'Posted' : 'Create post'}
                </button>
                {!checked && (
                  <Link
                    to="/loggedin"
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Back to discover
                  </Link>
                )}
              </div>
            </fieldset>
          </form>
          {checked && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to={`/items/${encodeURIComponent(form.organizationId)}/${postId}`}
                className="button-primary"
              >
                View your post
                <Icon name="arrow" className="size-4" />
              </Link>
              <Link to="/loggedin?author=me" className="button-secondary">
                See all your posts
              </Link>
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  )
}
