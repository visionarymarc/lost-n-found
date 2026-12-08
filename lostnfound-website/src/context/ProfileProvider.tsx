import { useEffect, useState, type ReactNode } from 'react'
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from './auth'
import { ProfileContext } from './profile'
import { emptyProfile, type UserProfile } from '../services/profiles'

function ProfileSession({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [legacyName, setLegacyName] = useState('')
  const [savedProfile, setSavedProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [ambientPreview, setAmbientPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    let active = true
    // Older accounts may not have a custom profile yet.
    void getDoc(doc(db, 'users', user.uid)).then((snapshot) => {
      if (!active) return
      const data = snapshot.data()
      setLegacyName([data?.first_name, data?.last_name]
        .filter((value) => typeof value === 'string').join(' ').trim())
    }).catch(() => { /* Auth's display name remains available as a fallback. */ })

    const unsubscribe = onSnapshot(doc(db, 'profiles', user.uid), (snapshot) => {
      setSavedProfile(snapshot.exists() ? { ...emptyProfile, ...snapshot.data() } as UserProfile : null)
      setLoading(false)
      setError('')
    }, () => {
      setLoading(false)
      setError('Your profile could not be loaded. Please try again.')
    })
    return () => { active = false; unsubscribe() }
  }, [user, version])

  const profile = savedProfile ?? {
    ...emptyProfile,
    displayName: legacyName || user?.displayName || user?.email?.split('@')[0] || 'Your profile',
  }

  useEffect(() => {
    const color = ambientPreview ?? profile.ambientColor
    document.documentElement.style.setProperty('--ambient-color', /^#[0-9a-fA-F]{6}$/.test(color) ? color : emptyProfile.ambientColor)
    return () => { document.documentElement.style.removeProperty('--ambient-color') }
  }, [ambientPreview, profile.ambientColor])

  return (
    <ProfileContext.Provider value={{ profile, loading, error, setAmbientPreview, retry: () => {
      setLoading(true)
      setError('')
      setVersion((value) => value + 1)
    } }}>
      {children}
    </ProfileContext.Provider>
  )
}

export default function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return <ProfileSession key={user?.uid ?? 'guest'}>{children}</ProfileSession>
}
