
import { useEffect, useState, type ReactNode } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from './auth'
import { ProfileContext } from './profile'
import { emptyProfile, type UserProfile } from '../services/profiles'

function ProfileSession({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [legacyName, setLegacyName] = useState('')
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    let active = true

    setLoading(true)
    setError('')

    getDoc(doc(db, 'users', user.uid))
      .then((snapshot) => {
        const data = snapshot.data()

        if (active) {
          setLegacyName(
            [data?.first_name, data?.last_name]
              .filter((value) => typeof value === 'string')
              .join(' ')
              .trim(),
          )
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setLegacyName('')
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [user, version])

  const profile: UserProfile = {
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

export default function ProfileProvider({
  children,
}: {
  children: ReactNode
}) {
  const { user } = useAuth()

  // Reset profile state and effects when the signed-in account changes.
  return (
    <ProfileSession key={user?.uid ?? 'guest'}>
      {children}
    </ProfileSession>
  )
}
