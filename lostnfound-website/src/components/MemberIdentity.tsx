
import { useAuth } from '../context/auth'
import { useProfile } from '../context/profile'
import Avatar from './Avatar'

export default function MemberIdentity({
  uid,
  firstName: first_name,
  lastName: last_name,
  profilePicture: profile_picture,
  subtitle,
}: {
  uid: string
  firstName?: string
  lastName?: string
  profilePicture?: string
  subtitle?: string
}) {
  const { user } = useAuth()
  const { profile } = useProfile()

  const isCurrentUser = uid === user?.uid

  const postDisplayName = [first_name, last_name]
    .filter(Boolean)
    .join(' ')

  const identity = {
    displayName:
      postDisplayName ||
      (isCurrentUser ? profile.displayName : 'Community member'),
    photoURL:
      profile_picture ||
      (isCurrentUser ? profile.photoURL : ''),
  }

  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={identity.displayName} photo={identity.photoURL} />

      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">
          {identity.displayName}
          {isCurrentUser ? ' (you)' : ''}
        </span>

        {subtitle && (
          <span className="block truncate text-xs text-muted-foreground">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  )
}
