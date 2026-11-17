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
          <h1>My stats</h1>
          <p>Gain insight on your activity.</p>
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
      {editing && <ProfileEditor
        initial={profile}
        onClose={() => setEditing(false)}
        onSaved={() => { setEditing(false); setSaved(true) }}
      />}
    </StandaloneLayout>
  )
}
