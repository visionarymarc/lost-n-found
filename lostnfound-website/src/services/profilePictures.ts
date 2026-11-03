import { doc, updateDoc, type Firestore } from 'firebase/firestore'

export const maxProfilePictureLength = 160000
export const defaultProfilePictures = [
  { name: 'Landscape 1', src: '/avatars/avatar-01.svg' },
  { name: 'Landscape 2', src: '/avatars/avatar-02.svg' },
  { name: 'Landscape 3', src: '/avatars/avatar-03.svg' },
  { name: 'Landscape 4', src: '/avatars/avatar-04.svg' },
  { name: 'Landscape 5', src: '/avatars/avatar-05.svg' },
  { name: 'Landscape 6', src: '/avatars/avatar-06.svg' },
  { name: 'Landscape 7', src: '/avatars/avatar-07.svg' },
  { name: 'Landscape 8', src: '/avatars/avatar-08.svg' },
  { name: 'Landscape 9', src: '/avatars/avatar-09.svg' },
  { name: 'Landscape 10', src: '/avatars/avatar-10.svg' },
] as const

export async function saveProfilePicture(db: Firestore, uid: string, picture: string) {
  if (!uid || uid.includes('/')) throw new Error('Sign in to change your picture.')
  const isDefault = defaultProfilePictures.some((avatar) => avatar.src === picture)
  const isUpload = typeof picture === 'string' && picture.length <= maxProfilePictureLength
    && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(picture)
  if (!isDefault && !isUpload) throw new Error('Choose a default picture or upload a JPG, PNG, or WebP image.')
  // Update only the existing account's photo; never create a parallel profile record.
  await updateDoc(doc(db, 'users', uid), { profile_picture: picture })
}
