export default function ProfileCover({ photo, compact = false }: {
  photo: string
  compact?: boolean
}) {
  return <div className={`profile-banner ${compact ? 'profile-banner-compact' : ''}`}>
    {photo && <img src={photo} alt="Your profile banner" className="profile-banner-image" />}
  </div>
}
