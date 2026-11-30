import { useState } from 'react'
import { useAuth } from '../../context/auth'
import { useProfile } from '../../context/profile'
import StandaloneLayout from '../../components/StandaloneLayout'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import ProfileEditor from './ProfileEditor'
import ProfileStats from './ProfileStats'
import ProfileCover from './ProfileCover'
import ProfileActivity from './ProfileActivity'
import useProfileActivity, { type ProfileView } from './useProfileActivity'
import './profile.css'

export default function Profile() {
  const { user } = useAuth()
  const { profile, loading, error, retry } = useProfile()
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [view, setView] = useState<ProfileView>('all')
  const activity = useProfileActivity(view)
  const joined = user?.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : ''
  const details = [
    { label: 'School', icon: 'school', value: profile.school },
    { label: 'Workplace', icon: 'briefcase', value: profile.workplace },
    { label: 'Location', icon: 'pin', value: profile.location },
  ] as const

  return <StandaloneLayout className="profile-page simple-profile">
    <div className="page-heading">
      <h1>My profile</h1>
    </div>
    {saved && <p role="status" className="notice-success mb-5 flex items-center gap-2">
      <Icon name="check" className="size-4" />Your profile has been saved.
    </p>}
    {error && <p role="alert" className="notice-error mb-5">{error} <button type="button" onClick={retry} className="font-bold underline">Retry</button></p>}
    <section className="profile-hero simple-profile-card" aria-label="Profile overview" aria-busy={loading}>
      <ProfileCover photo={profile.bannerURL} />
      <div className="simple-profile-body">
        <div className="simple-profile-top">
          <div className="profile-avatar-wrap"><Avatar name={profile.displayName} photo={profile.photoURL} className="size-24 text-3xl sm:size-28" /></div>
          <button type="button" className="button-secondary" disabled={loading || !!error}
            onClick={() => { setEditing(true); setSaved(false) }}><Icon name="edit" className="size-4" />Edit profile</button>
        </div>
        <h2 className="simple-profile-name">{loading ? 'Loading your profile…' : profile.displayName}</h2>
        {joined && <p className="simple-profile-joined">Member since {joined}</p>}
        {profile.bio && <p className="simple-profile-bio">{profile.bio}</p>}
        {details.some((detail) => detail.value) && <dl className="simple-profile-details">
          {details.filter((detail) => detail.value).map(({ label, icon, value }) => <div key={label}>
            <Icon name={icon} className="size-4" /><div><dt>{label}</dt><dd>{value}</dd></div>
          </div>)}
        </dl>}
      </div>
      <ProfileStats activity={activity} view={view} onChange={setView} />
    </section>
    <p className="simple-profile-privacy"><Icon name="shield" className="size-3.5" />Only your name and profile photo are visible to other members. Your other details stay private.</p>
    <ProfileActivity activity={activity} view={view} />
    {editing && <ProfileEditor initial={profile} onClose={() => setEditing(false)}
      onSaved={() => { setEditing(false); setSaved(true) }} />}
  </StandaloneLayout>
}
