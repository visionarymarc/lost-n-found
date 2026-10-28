import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../context/auth'
import { useProfile } from '../context/profile'
import Avatar from './Avatar'

export default function MemberIdentity({
  uid,
  subtitle,
}: {
  uid: string
  subtitle?: string
}) {
  const { user } = useAuth()
  const { profile } = useProfile()
  const [member, setMember] = useState<{
    uid: string
    displayName: string
    photoURL: string
  } | null>(null)
  useEffect(() => {
    if (uid === user?.uid) return
    return onSnapshot(
      doc(db, 'public_profiles', uid),
      (snapshot) => {
        const data = snapshot.data()
        setMember({
          uid,
          displayName:
            typeof data?.displayName === 'string'
              ? data.displayName
              : 'Community member',
          photoURL: typeof data?.photoURL === 'string' ? data.photoURL : '',
        })
      },
      () => {
        setMember(null)
      },
    )
  }, [uid, user?.uid])
  const identity =
    uid === user?.uid
      ? profile
      : member?.uid === uid
        ? member
        : { displayName: 'Community member', photoURL: '' }
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={identity.displayName} photo={identity.photoURL} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">
          {identity.displayName}
          {uid === user?.uid ? ' (you)' : ''}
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
