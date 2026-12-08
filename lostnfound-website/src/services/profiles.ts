import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'

export interface UserProfile {
  displayName: string
  bio: string
  workplace: string
  school: string
  location: string
  photoURL: string
  bannerURL: string
  ambientColor: string
}

export const profileLimits = {
  displayName: 80,
  bio: 500,
  workplace: 120,
  school: 120,
  location: 120,
  photoURL: 160000,
  bannerURL: 480000,
  ambientColor: 7,
} as const
export const emptyProfile: UserProfile = {
  displayName: '',
  bio: '',
  workplace: '',
  school: '',
  location: '',
  photoURL: '',
  bannerURL: '',
  ambientColor: '#6497b1',
}

export function validateProfile(input: UserProfile): UserProfile {
  const profile = { ...emptyProfile }
  const values = { ...emptyProfile, ...input }
  for (const key of Object.keys(profileLimits) as (keyof typeof profileLimits)[]) {
    if (
      typeof values[key] !== 'string' ||
      values[key].trim().length > profileLimits[key]
    ) {
      throw new Error(
        `${key === 'photoURL' ? 'Photo' : key} is too long or invalid.`,
      )
    }
    profile[key] = values[key].trim()
  }
  if (!profile.displayName) throw new Error('Please enter your display name.')
  if (!/^#[0-9a-fA-F]{6}$/.test(profile.ambientColor)) {
    throw new Error('Choose a valid ambient lighting color.')
  }
  for (const image of [profile.photoURL, profile.bannerURL]) {
    if (
      image &&
      !(
        /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) ||
        image.startsWith('https://firebasestorage.googleapis.com/v0/b/')
      )
    ) {
      throw new Error('Please upload a JPG, PNG, or WebP photo.')
    }
  }
  return profile
}

export function createProfileService(db: Firestore, uid: string) {
  if (!uid || uid.includes('/'))
    throw new Error('Sign in to manage your profile.')
  return {
    async getProfile(): Promise<UserProfile | null> {
      const snapshot = await getDoc(doc(db, 'profiles', uid))
      return snapshot.exists()
        ? ({ ...emptyProfile, ...snapshot.data() } as UserProfile)
        : null
    },
    async saveProfile(input: UserProfile) {
      const profile = validateProfile(input)
      const batch = writeBatch(db)
      batch.set(doc(db, 'profiles', uid), {
        ...profile,
        updatedAt: serverTimestamp(),
      })
      // Only name and photo are shared. Email and the rest of the profile stay private.
      batch.set(doc(db, 'public_profiles', uid), {
        displayName: profile.displayName,
        photoURL: profile.photoURL,
        updatedAt: serverTimestamp(),
      })

      // Legacy user document: store the profile picture URL.
      batch.set(
        doc(db, 'users', uid),
        {
          profile_picture: profile.photoURL,
        },
        { merge: true }
      )
      await batch.commit()
      return profile
    },
  }
}
