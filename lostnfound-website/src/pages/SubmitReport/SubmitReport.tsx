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
import type { PostMedia, SelectedAttachment } from '../../services/postMediaTypes'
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
  const [attachments, setAttachments] = useState<SelectedAttachment[]>([])
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [saveAttempted, setSaveAttempted] = useState(false)
  const [organizations, setOrganizations] = useState<PostOrganization[]>([])
  const [orgLoading, setOrgLoading] = useState(true)
  const [orgError, setOrgError] = useState('')
  const [locations, setLocations] = useState<OrgLocation[]>([])
  const [locationsLoading, setLocationsLoading] = useState(false)
  const [selectedLocationId, setSelectedLocationId] = useState('')
  const [foundLocationMode, setFoundLocationMode] = useState<
    'none' | 'custom' | 'organization'
  >('none')

  function handleFoundLocationModeChange(
    mode: 'none' | 'custom' | 'organization',
  ) {
    setFoundLocationMode(mode)
    setError('')
    if (mode === 'none') {
      setSelectedLocationId('')
      update('location', '')
    } else if (mode === 'custom') {
      setSelectedLocationId('__custom__')
      update('location', '')
    } else if (mode === 'organization') {
      setSelectedLocationId('')
      update('location', '')
    }
  }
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
    if (!form.organizationId) return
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
    ] as const) {
      if (!form[field].trim() || form[field].trim().length > max) {
        setError(`${label} must contain 1–${max} characters.`)
        return
      }
    }

    let finalLocation = ''
    let finalLocationId: string | undefined = undefined

    if (type === 'lost') {
      if (!form.location.trim() || form.location.trim().length > 200) {
        setError('Location must contain 1–200 characters.')
        return
      }
      finalLocation = form.location.trim()
      const isManaged = Boolean(
        selectedLocationId &&
          selectedLocationId !== '__custom__' &&
          locations.some(
            (loc) => loc.id === selectedLocationId && loc.name === finalLocation,
          ),
      )
      if (isManaged) {
        finalLocationId = selectedLocationId
      }
    } else {
      if (foundLocationMode === 'custom') {
        const trimmed = form.location.trim()
        if (!trimmed || trimmed.length > 200) {
          setError('Custom location must contain 1–200 characters.')
          return
        }
        finalLocation = trimmed
        finalLocationId = undefined
      } else if (foundLocationMode === 'organization') {
        if (!selectedLocationId || selectedLocationId === '__custom__') {
          setError('Please select an organization location or choose another option.')
          return
        }
        const matched = locations.find((loc) => loc.id === selectedLocationId)
        if (!matched) {
          setError('Selected organization location is invalid.')
          return
        }
        finalLocation = matched.name
        finalLocationId = matched.id
      } else {
        finalLocation = ''
        finalLocationId = undefined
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
    inFlight.current = true
    setSubmitting(true)
    let publishing = false
    try {
      // Stable per-file IDs let the uploader recover earlier files on a partial retry.
      const media: PostMedia[] = []
      for (const { id, file } of attachments) {
        const completed = media.length
        const attachment = await uploadPostMedia(storage, {
          organizationId: form.organizationId, userId: user.uid, postId, mediaId: id, file,
          onProgress: (percent) => setUploadProgress(Math.round((completed * 100 + percent) / attachments.length)),
        })
        media.push(attachment)
      }
      setUploadProgress(null)
      publishing = true
      setSaveAttempted(true)
      await createPostService(db, user.uid).createPost(
        form.organizationId,
        {
          type,
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category as ItemCategory,
          location: finalLocation,
          occurredAt,
          locationId: finalLocationId,
        },
        postId,
        media,
      )
      setChecked(true)
    } catch (error) {
      const code = (error as { code?: string }).code
      const rejected = ['functions/invalid-argument', 'functions/failed-precondition', 'functions/permission-denied', 'functions/unauthenticated'].includes(code ?? '')
      if (rejected) setSaveAttempted(false)
      setError(
        !publishing ? 'An attachment could not be uploaded. Your post has not been published. Retry or remove the file.' :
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
            distinguishing detail private to verify the owner.{' '}
            {type === 'found'
              ? 'Text details are required; drop-off location and media are optional.'
              : 'Text fields are required; an image or video is optional.'}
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
                          setSelectedLocationId('')
                          update('location', '')
                          setFoundLocationMode('none')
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
                    setFoundLocationMode('none')
                    if (!newOrgId) {
                      setLocations([])
                    } else {
                      setLocationsLoading(true)
                    }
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
              {type === 'lost' ? (
                locations.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="post-location-select"
                      className="text-sm font-medium"
                    >
                      Last seen location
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
                    label="Last seen location"
                    placeholder="e.g. Library, second floor"
                    value={form.location}
                    onChange={(value) => update('location', value)}
                  />
                )
              ) : (
                <div className="flex flex-col gap-2 rounded-lg border border-border bg-card/60 p-4">
                  <div className="flex items-baseline justify-between">
                    <label className="text-sm font-medium text-foreground">
                      Where did you leave the item?
                    </label>
                    <span className="text-xs font-medium text-muted-foreground">
                      Optional
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Indicate where you left the item so the owner has an easier time retrieving it, or leave blank if you have it with you.
                  </p>

                  <div
                    className="mt-2 flex flex-wrap gap-2.5"
                    role="radiogroup"
                    aria-label="Where did you leave the item?"
                  >
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                        foundLocationMode === 'none'
                          ? 'border-primary bg-secondary text-primary'
                          : 'border-border bg-card text-muted-foreground hover:bg-secondary/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="found-location-mode"
                        value="none"
                        checked={foundLocationMode === 'none'}
                        onChange={() => handleFoundLocationModeChange('none')}
                        className="accent-primary"
                      />
                      No location
                    </label>

                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                        foundLocationMode === 'custom'
                          ? 'border-primary bg-secondary text-primary'
                          : 'border-border bg-card text-muted-foreground hover:bg-secondary/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="found-location-mode"
                        value="custom"
                        checked={foundLocationMode === 'custom'}
                        onChange={() => handleFoundLocationModeChange('custom')}
                        className="accent-primary"
                      />
                      Custom location
                    </label>

                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                        foundLocationMode === 'organization'
                          ? 'border-primary bg-secondary text-primary'
                          : 'border-border bg-card text-muted-foreground hover:bg-secondary/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="found-location-mode"
                        value="organization"
                        checked={foundLocationMode === 'organization'}
                        onChange={() => handleFoundLocationModeChange('organization')}
                        className="accent-primary"
                      />
                      Organization location
                    </label>
                  </div>

                  {foundLocationMode === 'none' && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      No drop-off location will be attached to this post.
                    </p>
                  )}

                  {foundLocationMode === 'custom' && (
                    <div className="mt-2">
                      <FormField
                        id="post-found-location-custom"
                        label="Custom drop-off location"
                        placeholder="e.g. Handed to front desk attendant at Campus Center"
                        value={form.location}
                        onChange={(value) => update('location', value)}
                        required={false}
                      />
                    </div>
                  )}

                  {foundLocationMode === 'organization' && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {locationsLoading ? (
                        <p className="text-xs text-muted-foreground">
                          Loading organization locations…
                        </p>
                      ) : locations.length === 0 ? (
                        <div className="rounded-lg border border-border bg-secondary/50 p-3 text-xs text-muted-foreground">
                          No predefined organization locations available. You can enter a custom location or leave this field blank.
                        </div>
                      ) : (
                        <>
                          <label
                            htmlFor="post-found-location-select"
                            className="text-xs font-medium text-muted-foreground"
                          >
                            Select an organization location
                          </label>
                          <select
                            id="post-found-location-select"
                            value={selectedLocationId}
                            onChange={(event) => {
                              const val = event.target.value
                              setSelectedLocationId(val)
                              const matched = locations.find((l) => l.id === val)
                              if (matched) {
                                update('location', matched.name)
                              } else {
                                update('location', '')
                              }
                            }}
                            className={controlClass}
                          >
                            <option value="">Choose a location</option>
                            {locations.map((loc) => (
                              <option key={loc.id} value={loc.id}>
                                {loc.name}
                              </option>
                            ))}
                          </select>
                          {selectedLocationId && form.location && (
                            <div className="flex items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
                              <Icon name="pin" className="size-3.5 text-primary" />
                              Selected drop-off location:{' '}
                              <strong className="text-foreground">
                                {form.location}
                              </strong>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
              <FormField
                id="post-date"
                label={type === 'lost' ? 'Date & time lost' : 'Date & time found'}
                type="datetime-local"
                value={form.occurredAt}
                onChange={(value) => update('occurredAt', value)}
              />
              <PostImagePicker attachments={attachments} onChange={(next) => {
                setAttachments(next)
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
