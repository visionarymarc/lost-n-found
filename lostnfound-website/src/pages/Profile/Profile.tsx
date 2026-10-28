import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth'
import { auth, db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import { useProfile } from '../../context/profile'
import {
  createProfileService,
  profileLimits,
  type UserProfile,
} from '../../services/profiles'
import { prepareProfilePhoto } from '../../utils/profilePhoto'
import { usePostFeed } from '../../hooks/usePostFeed'
import AppShell from '../../components/AppShell'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import PostCollection from '../../components/PostCollection'

function ProfileEditor({
  initial,
  onClose,
  onSaved,
}: {
  initial: UserProfile
  onClose: () => void
  onSaved: () => void
}) {
  const { user } = useAuth()
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)
  const dirty = Object.keys(profileLimits).some(
    (key) =>
      form[key as keyof UserProfile] !== initial[key as keyof UserProfile],
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function close() {
    if (
      !busy &&
      !photoBusy &&
      (!dirty || window.confirm('Discard your unsaved profile changes?'))
    )
      onClose()
  }
  function update(field: keyof UserProfile, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setError('')
  }
  async function photo(file?: File) {
    if (!file) return
    setPhotoBusy(true)
    setError('')
    try {
      update('photoURL', await prepareProfilePhoto(file))
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'This photo could not be opened.',
      )
    } finally {
      setPhotoBusy(false)
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!user || inFlight.current || photoBusy) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      await createProfileService(db, user.uid).saveProfile(form)
      onSaved()
    } catch {
      setError(
        'Your changes could not be saved. Check your connection and try again. Your edits are still here.',
      )
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return (
    <Modal title="Make yourself at home" onClose={close}>
      <form onSubmit={save}>
        <p className="mb-6 text-sm leading-6 text-muted-foreground">
          A familiar face. A little about you. Make this space yours.
        </p>
        <fieldset disabled={busy || photoBusy} className="space-y-5">
          <div className="flex items-center gap-5 rounded-2xl bg-background p-4">
            <Avatar
              name={form.displayName}
              photo={form.photoURL}
              className="size-20 text-2xl"
            />
            <div>
              <label
                className="button-secondary cursor-pointer"
                htmlFor="profile-photo"
              >
                <Icon name="camera" className="size-4" />
                {photoBusy ? 'Preparing photo…' : 'Upload photo'}
              </label>
              <input
                id="profile-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  void photo(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                JPG, PNG, or WebP. Up to 5 MB.
                <br />
                Photos are cropped to a square.
              </p>
              {form.photoURL && (
                <button
                  type="button"
                  onClick={() => update('photoURL', '')}
                  className="mt-2 text-xs font-semibold text-red-700"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>
          <label className="field-label" htmlFor="profile-name">
            Display name
            <input
              id="profile-name"
              className="form-input"
              autoComplete="nickname"
              required
              maxLength={80}
              value={form.displayName}
              onChange={(event) => update('displayName', event.target.value)}
            />
          </label>
          <label className="field-label" htmlFor="profile-bio">
            About you{' '}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
            <textarea
              id="profile-bio"
              className="form-input"
              rows={4}
              maxLength={500}
              placeholder="A little introduction, your interests, or what brings you here…"
              value={form.bio}
              onChange={(event) => update('bio', event.target.value)}
            />
            <span className="block text-right text-xs font-normal text-muted-foreground">
              {form.bio.length}/500
            </span>
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="field-label" htmlFor="profile-school">
              School
              <input
                id="profile-school"
                className="form-input"
                maxLength={120}
                placeholder="Where you learn"
                value={form.school}
                onChange={(event) => update('school', event.target.value)}
              />
            </label>
            <label className="field-label" htmlFor="profile-work">
              Workplace
              <input
                id="profile-work"
                className="form-input"
                maxLength={120}
                autoComplete="organization"
                placeholder="Where you work"
                value={form.workplace}
                onChange={(event) => update('workplace', event.target.value)}
              />
            </label>
          </div>
          <label className="field-label" htmlFor="profile-location">
            Location
            <input
              id="profile-location"
              className="form-input"
              maxLength={120}
              autoComplete="address-level2"
              placeholder="City or campus, not your home address"
              value={form.location}
              onChange={(event) => update('location', event.target.value)}
            />
          </label>
          <p className="flex gap-2 text-xs leading-5 text-muted-foreground">
            <Icon name="shield" className="mt-0.5 size-4 shrink-0" />
            Only your display name and photo are visible to other signed-in
            members. Your other details stay private. School and workplace
            details do not change organization membership.
          </p>
          {error && (
            <p role="alert" className="notice-error">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <button type="button" onClick={close} className="button-secondary">
              Cancel
            </button>
            <button
              className="button-primary"
              disabled={!form.displayName.trim() || busy || photoBusy}
            >
              {busy ? 'Saving…' : 'Save changes'}
              <Icon name="check" className="size-4" />
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}

export default function Profile() {
  const { user } = useAuth()
  const { profile, loading, error, retry } = useProfile()
  const feed = usePostFeed(true)
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [accountBusy, setAccountBusy] = useState(false)
  const [accountNotice, setAccountNotice] = useState('')
  const [accountError, setAccountError] = useState('')
  const completion = Math.round(
    ([
      profile.displayName,
      profile.bio,
      profile.photoURL,
      profile.school || profile.workplace,
      profile.location,
    ].filter(Boolean).length /
      5) *
      100,
  )
  const joined = user?.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : ''
  async function account(action: 'reset' | 'verify' | 'logout') {
    if (!user || accountBusy) return
    setAccountBusy(true)
    setAccountNotice('')
    setAccountError('')
    try {
      if (action === 'reset' && user.email) {
        await sendPasswordResetEmail(auth, user.email)
        setAccountNotice(
          'Password reset email sent. Check your inbox and spam folder.',
        )
      }
      if (action === 'verify') {
        await sendEmailVerification(user)
        setAccountNotice(
          'Verification email sent. Follow the link, then reload this page.',
        )
      }
      if (action === 'logout') {
        await signOut(auth)
        navigate('/')
      }
    } catch {
      setAccountError(
        'That action could not be completed. Please wait a moment and try again.',
      )
    } finally {
      setAccountBusy(false)
    }
  }
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">A little more you</p>
          <h1>My profile</h1>
          <p>Your story, your community, and the things you help bring home.</p>
        </div>
        <Link to="/messages" className="button-secondary">
          <Icon name="chat" className="size-4" />
          Your chats
        </Link>
      </div>
      {saved && (
        <p
          role="status"
          className="notice-success mb-5 flex items-center gap-2"
        >
          <Icon name="check" className="size-4" />
          Your profile has been saved.
          <button
            onClick={() => setSaved(false)}
            aria-label="Dismiss confirmation"
            className="ml-auto"
          >
            <Icon name="close" className="size-4" />
          </button>
        </p>
      )}
      {error && (
        <p role="alert" className="notice-error mb-5">
          {error}{' '}
          <button onClick={retry} className="font-bold underline">
            Retry
          </button>
        </p>
      )}
      <section className="profile-hero" aria-label="Profile overview">
        <div className="profile-cover">
          <span className="profile-cover-kicker">
            <Icon name="heart" className="size-4" />A familiar face. A stronger
            community.
          </span>
          <div className="cover-orbit orbit-one" />
          <div className="cover-orbit orbit-two" />
          <span className="cover-spark">✦</span>
        </div>
        <div className="relative px-6 pb-7 sm:px-8">
          <div className="flex items-end justify-between gap-3">
            <div className="profile-avatar-wrap">
              <Avatar
                name={profile.displayName}
                photo={profile.photoURL}
                className="size-24 text-3xl sm:size-28"
              />
              <button
                aria-label="Change profile photo"
                onClick={() => setEditing(true)}
                disabled={loading || !!error}
                className="profile-camera"
              >
                <Icon name="camera" className="size-4" />
              </button>
            </div>
            <button
              onClick={() => {
                setEditing(true)
                setSaved(false)
              }}
              disabled={loading || !!error}
              className="button-secondary mb-1"
            >
              <Icon name="edit" className="size-4" />
              Edit profile
            </button>
          </div>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="break-words text-3xl text-primary sm:text-4xl">
                {loading ? 'Loading your profile…' : profile.displayName}
              </h2>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <Icon name="pin" className="size-4" />
                {profile.location || 'A member of the community'}
              </p>
            </div>
            <span className="member-chip">
              <Icon name="heart" className="size-3.5" />
              Community member
            </span>
          </div>
          {joined && (
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <Icon name="clock" className="size-3.5" />
              Here since {joined}
            </p>
          )}
        </div>
        <div className="profile-stats">
          {[
            { label: 'Your posts', value: feed.counts?.total },
            {
              label: 'Active posts',
              value: feed.counts
                ? feed.counts.total - feed.counts.resolved
                : undefined,
            },
            { label: 'Resolved', value: feed.counts?.resolved },
            {
              label: 'Communities',
              value:
                feed.loading || feed.error
                  ? undefined
                  : feed.organizations.length,
            },
          ].map((stat) => (
            <div key={stat.label}>
              <strong>{stat.value ?? '—'}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>
      <div className="profile-columns mt-7">
        <aside className="space-y-5">
          <section className="surface p-6">
            <h2 className="text-2xl text-primary">A little about me</h2>
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">
              {profile.bio ||
                'Every connection starts with a hello. Add a short introduction to make this space feel like you.'}
            </p>
            <dl className="mt-6 space-y-5">
              {(
                [
                  { label: 'School', value: profile.school, icon: 'school' },
                  {
                    label: 'Workplace',
                    value: profile.workplace,
                    icon: 'briefcase',
                  },
                  { label: 'Location', value: profile.location, icon: 'pin' },
                ] as const
              ).map((detail) => (
                <div key={detail.label} className="flex gap-3">
                  <Icon
                    name={detail.icon}
                    className="mt-1 size-5 text-primary"
                  />
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">
                      {detail.label}
                    </dt>
                    <dd className="mt-1 break-words text-sm font-medium">
                      {detail.value || 'Not added yet'}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
            <p className="mt-6 flex items-center gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
              <Icon name="shield" className="size-3.5" />
              These details are only visible to you.
            </p>
          </section>
          <section className="surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg text-primary">Make it yours</h2>
              <span className="text-xs font-bold text-primary">
                {completion}%
              </span>
            </div>
            <progress
              aria-label="Profile completeness"
              max={100}
              value={completion}
              className="profile-progress mt-4"
            />
            <p className="mt-3 text-xs leading-6 text-muted-foreground">
              {completion === 100
                ? 'All the little details are here. Looking good.'
                : 'Add a photo, a short bio, your school or workplace, and a location.'}
            </p>
            <button
              disabled={loading || !!error}
              onClick={() => setEditing(true)}
              className="mt-4 flex items-center gap-2 text-xs font-bold text-primary"
            >
              {completion === 100
                ? 'Update your profile'
                : 'Complete your profile'}
              <Icon name="arrow" className="size-4" />
            </button>
          </section>
          <section className="surface p-6">
            <h2 className="text-xl text-primary">Account & security</h2>
            <p className="mt-3 break-all text-sm text-muted-foreground">
              {user?.email}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Icon
                name={user?.emailVerified ? 'shield' : 'mail'}
                className="size-3.5"
              />
              {user?.emailVerified
                ? 'Email verified'
                : 'Email not yet verified'}
            </p>
            <div className="mt-5 flex flex-col items-start gap-4">
              {!user?.emailVerified && (
                <button
                  onClick={() => account('verify')}
                  disabled={accountBusy}
                  className="text-xs font-semibold text-primary"
                >
                  Send verification email
                </button>
              )}
              <button
                onClick={() => account('reset')}
                disabled={accountBusy || !user?.email}
                className="text-xs font-semibold text-primary"
              >
                Send password reset email
              </button>
              <button
                onClick={() => account('logout')}
                disabled={accountBusy}
                className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"
              >
                <Icon name="logout" className="size-3.5" />
                Log out
              </button>
            </div>
            {accountNotice && (
              <p role="status" className="notice-success mt-4">
                {accountNotice}
              </p>
            )}
            {accountError && (
              <p role="alert" className="notice-error mt-4">
                {accountError}
              </p>
            )}
          </section>
        </aside>
        <section id="my-posts" className="min-w-0 scroll-mt-36">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow mb-2">Your little acts of good</p>
              <h2 className="text-3xl text-primary">My posts</h2>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">
                Your posts in communities where you are an active member.
              </p>
            </div>
            <Link to="/report/new" className="button-primary">
              <Icon name="plus" className="size-4" />
              New post
            </Link>
          </div>
          <PostCollection feed={feed} mine />
        </section>
      </div>
      {editing && (
        <ProfileEditor
          initial={profile}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            setSaved(true)
          }}
        />
      )}
    </AppShell>
  )
}
