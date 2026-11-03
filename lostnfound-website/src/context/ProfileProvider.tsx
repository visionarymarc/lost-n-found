import { useEffect, useState, type ReactNode } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from './auth'
import { ProfileContext, type UserIdentity } from './profile'

function ProfileSession({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [saved, setSaved] = useState<UserIdentity | null>(null)
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!user) return
    // The existing account document supplies identity throughout the app.
    // This listener only reads the signed-in user's own document.
    return onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
      const data = snapshot.data()
      setSaved(data ? {
        displayName: [data.first_name, data.last_name]
          .filter((value) => typeof value === 'string')
          .join(' ').trim(),
        photoURL: typeof data.profile_picture === 'string' ? data.profile_picture : '',
      } : null)
      setLoading(false)
      setError('')
    }, () => {
      setSaved(null)
      setLoading(false)
      setError('Your account details could not be loaded.')
    })
  }, [user, version])

  const profile = {
    displayName: saved?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Community member',
    photoURL: saved?.photoURL || user?.photoURL || '',
  }
  return (
    <ProfileContext.Provider value={{
      profile,
      loading,
      error,
      retry: () => { setLoading(true); setVersion((value) => value + 1) },
    }}>
      {children}
    </ProfileContext.Provider>
  )
}

export default function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  // Reset identity, page state, and listeners when the signed-in account changes.
  return <ProfileSession key={user?.uid ?? 'guest'}>{children}</ProfileSession>
}
