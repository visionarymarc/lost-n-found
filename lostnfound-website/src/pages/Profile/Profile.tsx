import { useState } from 'react'
import { useAuth } from '../../context/auth'
import { useProfile } from '../../context/profile'
import StandaloneLayout from '../../components/StandaloneLayout'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import ProfileEditor from './ProfileEditor'
import ProfileStats from './ProfileStats'

export default function Profile() {
  const { user } = useAuth()
  const { profile, loading, error, retry } = useProfile()
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const joined = user?.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, {
        month: 'long', year: 'numeric',
      })
    : ''

  return (
    <StandaloneLayout className="profile-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">Personal details</p>
          <h1>My profile</h1>
          <p>Your photo, bio, and community activity.</p>
        </div>
      </div>
      {saved && <p role="status" className="notice-success mb-5 flex items-center gap-2">
        <Icon name="check" className="size-4" />
        Your profile has been saved.
        <button type="button" onClick={() => setSaved(false)} aria-label="Dismiss confirmation" className="ml-auto">
          <Icon name="close" className="size-4" />
        </button>
      </p>}
      {error && <p role="alert" className="notice-error mb-5">
        {error} <button type="button" onClick={retry} className="font-bold underline">Retry</button>
      </p>}
      <section className="profile-hero" aria-label="Profile overview">
        <div className="profile-cover" aria-hidden="true">
          <div className="cover-orbit orbit-one" />
          <div className="cover-orbit orbit-two" />
        </div>
        <div className="relative px-6 pb-7 sm:px-8">
          <div className="flex items-end justify-between gap-3">
            <div className="profile-avatar-wrap">
              <Avatar name={profile.displayName} photo={profile.photoURL} className="size-24 text-3xl sm:size-28" />
            </div>
            <button
              type="button"
              onClick={() => { setEditing(true); setSaved(false) }}
              disabled={loading || !!error}
              className="button-secondary mb-1"
            >
              <Icon name="edit" className="size-4" /> Edit profile
            </button>
          </div>
          <h2 className="mt-5 wrap-break-word text-3xl text-primary sm:text-4xl">
            {loading ? 'Loading your profile…' : profile.displayName}
          </h2>
          {joined && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Icon name="clock" className="size-3.5" /> Here since {joined}
          </p>}
        </div>
        <ProfileStats />
      </section>
      <section className="surface profile-details" aria-labelledby="profile-about">
        <div className="profile-details-grid">
          <div>
            <h2 id="profile-about" className="text-xl text-primary">About me</h2>
            <p className="mt-4 whitespace-pre-wrap wrap-break-word text-sm leading-7 text-muted-foreground">
              {profile.bio || 'Add a short introduction when you edit your profile.'}
            </p>
          </div>
          <dl className="space-y-5">
            {([
              { label: 'School', value: profile.school, icon: 'school' },
              { label: 'Workplace', value: profile.workplace, icon: 'briefcase' },
              { label: 'Location', value: profile.location, icon: 'pin' },
            ] as const).map((detail) => <div key={detail.label} className="flex gap-3">
              <Icon name={detail.icon} className="mt-1 size-5 text-primary" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{detail.label}</dt>
                <dd className="mt-1 wrap-break-word text-sm font-medium">{detail.value || 'Not added yet'}</dd>
              </div>
            </div>)}
          </dl>
        </div>
        <p className="mt-7 flex items-start gap-2 border-t border-border pt-5 text-xs leading-6 text-muted-foreground">
          <Icon name="shield" className="mt-1 size-3.5" />
          Your bio and personal details are private. Only your name and photo are shared with other members.
        </p>
      </section>
      {editing && <ProfileEditor
        initial={profile}
        onClose={() => setEditing(false)}
        onSaved={() => { setEditing(false); setSaved(true) }}
      />}
    </StandaloneLayout>
  )
}
