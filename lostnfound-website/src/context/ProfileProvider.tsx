import { useEffect, useState, type ReactNode } from 'react'
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from './auth'
import { ProfileContext } from './profile'
import { emptyProfile, type UserProfile } from '../services/profiles'

function ProfileSession({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [saved, setSaved] = useState<UserProfile | null>(null)
  const [legacyName, setLegacyName] = useState('')
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!user) return
    let active = true
    getDoc(doc(db, 'users', user.uid))
      .then((snapshot) => {
        const data = snapshot.data()
        if (active)
          setLegacyName(
            [data?.first_name, data?.last_name]
              .filter((value) => typeof value === 'string')
              .join(' ')
              .trim(),
          )
      })
      .catch(() => {
        /* Legacy account data is optional; Auth still identifies the user. */
      })
    const unsubscribe = onSnapshot(
      doc(db, 'profiles', user.uid),
      (snapshot) => {
        setSaved(
          snapshot.exists()
            ? ({ ...emptyProfile, ...snapshot.data() } as UserProfile)
            : null,
        )
        setLoading(false)
        setError('')
      },
      () => {
        setError(
          'Your saved profile could not be loaded. Check your connection and try again.',
        )
        setLoading(false)
      },
    )
    return () => {
      active = false
      unsubscribe()
    }
  }, [user, version])

  const profile = saved ?? {
    ...emptyProfile,
    displayName:
      legacyName ||
      user?.displayName ||
      user?.email?.split('@')[0] ||
      'Your profile',
  }
  return (
    <ProfileContext.Provider
      value={{
        profile,
        loading,
        error,
        retry: () => {
          setLoading(true)
          setVersion((value) => value + 1)
        },
      }}
    >
      {children}
    </ProfileContext.Provider>
  )
}

export default function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  // Reset profile, page drafts, and listeners when the signed-in account changes.
  return <ProfileSession key={user?.uid ?? 'guest'}>{children}</ProfileSession>
}
