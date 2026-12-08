import { useEffect, useRef, useState, type FormEvent } from 'react'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import { useProfile } from '../../context/profile'
import { createProfileService, emptyProfile, type UserProfile } from '../../services/profiles'
import { prepareProfileBanner, prepareProfilePhoto } from '../../utils/profilePhoto'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import ProfileCover from './ProfileCover'
import { deleteObject, getDownloadURL, ref, uploadString } from 'firebase/storage'
import { storage } from '../../firebase/config'

export default function ProfileEditor({ initial, onClose, onSaved }: {
  initial: UserProfile
  onClose: () => void
  onSaved: () => void
}) {
  const { user } = useAuth()
  const { setAmbientPreview } = useProfile()
  const [baseline] = useState(initial)
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<'photoURL' | 'bannerURL' | null>(null)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(!navigator.onLine)
  const inFlight = useRef(false)
  const imageInFlight = useRef(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const bannerInput = useRef<HTMLInputElement>(null)
  const dirty = (Object.keys(emptyProfile) as (keyof UserProfile)[]).some((key) => form[key] !== baseline[key])
  const locked = busy || uploading !== null

  useEffect(() => {
    setAmbientPreview(form.ambientColor)
    return () => setAmbientPreview(null)
  }, [form.ambientColor, setAmbientPreview])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    const online = () => setOffline(false)
    const offline = () => setOffline(true)
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline) }
  }, [])
  function close() {
    if (!locked && (!dirty || window.confirm('Discard your unsaved profile changes?'))) onClose()
  }
  function update(field: keyof UserProfile, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setError('')
  }
  async function upload(field: 'photoURL' | 'bannerURL', file?: File) {
    if (!file || locked || imageInFlight.current) return

    imageInFlight.current = true
    setUploading(field)
    setError('')

    try {
      const prepared = await (
        field === 'photoURL'
          ? prepareProfilePhoto(file)
          : prepareProfileBanner(file)
      )

      // Keep the prepared image as a draft.
      // It will be uploaded when the user saves the profile.
      update(field, prepared)
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'This image could not be opened.'
      )
    } finally {
      imageInFlight.current = false
      setUploading(null)
    }
  }

  async function save(event: FormEvent) {
  event.preventDefault()

  if (!user || inFlight.current || imageInFlight.current || !dirty) return

  if (!navigator.onLine) {
    setError('You’re offline. Reconnect to save your changes.')
    return
  }

  if (!form.displayName.trim()) {
    setError('Please enter your display name.')
    return
  }

  inFlight.current = true
  setBusy(true)
  setError('')

  // Keep track of newly uploaded files in case saving Firestore fails.
  const uploadedRefs: ReturnType<typeof ref>[] = []

  try {
    const updatedForm = { ...form }

    // Upload only images that have been newly selected.
    const imageFields = [
      {
        field: 'photoURL' as const,
        filename: 'profile',
      },
      {
        field: 'bannerURL' as const,
        filename: 'banner',
      },
    ]

    for (const { field, filename } of imageFields) {
      const value = updatedForm[field]

      // Only upload prepared Base64 data URLs.
      // Existing download URLs and empty values are left unchanged.
      if (value.startsWith('data:image/')) {
        const imageRef = ref(
          storage,
          `users/${user.uid}/${filename}-${crypto.randomUUID()}.webp`
        )

        const upload = await uploadString(
          imageRef,
          value,
          'data_url',
          {
            contentType: 'image/webp',
            cacheControl: 'public, max-age=300',
          }
        )

        uploadedRefs.push(upload.ref)

        updatedForm[field] = await getDownloadURL(upload.ref)
      }
    }

    // Save the profile with the new download URLs.
    await createProfileService(db, user.uid).saveProfile(updatedForm)

    // Delete previous Storage images only after Firestore succeeds.
    const previousImages = [
      { oldURL: baseline.photoURL, newURL: updatedForm.photoURL },
      { oldURL: baseline.bannerURL, newURL: updatedForm.bannerURL },
    ]

    for (const { oldURL, newURL } of previousImages) {
      if (
        oldURL &&
        oldURL !== newURL &&
        oldURL.startsWith('https://firebasestorage.googleapis.com/')
      ) {
        try {
          await deleteObject(ref(storage, oldURL))
        } catch (error) {
          console.error('Could not delete previous profile image:', error)
        }
      }
    }

    onSaved()
  } catch (error) {
    console.error('Profile save failed:', error)

    // Clean up any newly uploaded images if the profile save failed.
    await Promise.all(
      uploadedRefs.map(async imageRef => {
        try {
          await deleteObject(imageRef)
        } catch (cleanupError) {
          console.error('Could not clean up uploaded image:', cleanupError)
        }
      })
    )

    setError(
      'Your changes could not be saved. Check your connection and try again. Your edits are still here.'
    )
  } finally {
    inFlight.current = false
    setBusy(false)
  }
}

  return <Modal title="Edit profile" onClose={close} className="simple-profile-editor">
    <form onSubmit={save}>
      <fieldset disabled={locked} className="profile-edit-fields">
        <section aria-label="Banner image" className="profile-banner-editor">
          <ProfileCover photo={form.bannerURL} compact />
          <div className="profile-banner-controls">
            <div className="profile-image-actions">
              <button type="button" className="button-secondary" onClick={() => bannerInput.current?.click()}>
                <Icon name="camera" className="size-4" />{uploading === 'bannerURL' ? 'Preparing…' : 'Upload banner'}
              </button>
              {form.bannerURL && <button type="button" className="profile-remove-image" onClick={() => update('bannerURL', '')}>Remove banner</button>}
            </div>
          </div>
          <input ref={bannerInput} id="profile-banner" type="file" className="sr-only" tabIndex={-1} aria-label="Upload banner image"
            accept="image/jpeg,image/png,image/webp" onChange={(event) => { void upload('bannerURL', event.target.files?.[0]); event.target.value = '' }} />
        </section>
        <section className="profile-photo-editor" aria-label="Profile picture">
          <Avatar name={form.displayName} photo={form.photoURL} className="size-16 text-xl" />
          <div className="profile-image-actions">
            <button type="button" className="button-secondary" onClick={() => photoInput.current?.click()}>
              <Icon name="camera" className="size-4" />{uploading === 'photoURL' ? 'Preparing…' : 'Upload photo'}
            </button>
            {form.photoURL && <button type="button" className="profile-remove-image" onClick={() => update('photoURL', '')}>Remove photo</button>}
          </div>
          <input ref={photoInput} id="profile-photo" type="file" className="sr-only" tabIndex={-1} aria-label="Upload profile photo"
            accept="image/jpeg,image/png,image/webp" onChange={(event) => { void upload('photoURL', event.target.files?.[0]); event.target.value = '' }} />
        </section>
        <p className="profile-image-hint">JPG, PNG, or WebP · Up to 5 MB each. Images are cropped to fit.</p>
        <label className="field-label" htmlFor="profile-name">Display name
          <input id="profile-name" className="form-input" autoComplete="nickname" required maxLength={80}
            value={form.displayName} onChange={(event) => update('displayName', event.target.value)} />
        </label>
        <div>
          <label className="field-label" htmlFor="profile-bio">About you <span className="profile-optional">(optional)</span>
            <textarea id="profile-bio" className="form-input" rows={3} maxLength={500} placeholder="About you"
              value={form.bio} onChange={(event) => update('bio', event.target.value)} />
          </label>
          <p className="profile-character-count">{form.bio.length}/500</p>
        </div>
        <div className="profile-form-grid">
          <label className="field-label" htmlFor="profile-school">School
            <input id="profile-school" className="form-input" maxLength={120} placeholder="Where you learn"
              value={form.school} onChange={(event) => update('school', event.target.value)} />
          </label>
          <label className="field-label" htmlFor="profile-work">Workplace
            <input id="profile-work" className="form-input" maxLength={120} autoComplete="organization" placeholder="Where you work"
              value={form.workplace} onChange={(event) => update('workplace', event.target.value)} />
          </label>
        </div>
        <label className="field-label" htmlFor="profile-location">Location
          <input id="profile-location" className="form-input" maxLength={120} autoComplete="address-level2" placeholder="City or campus"
            value={form.location} onChange={(event) => update('location', event.target.value)} />
        </label>
        <section className="profile-ambient-settings" aria-label="Website appearance">
          <label className="profile-light-picker profile-site-lighting" htmlFor="profile-light">
            <span>Website ambient lighting</span>
            <input id="profile-light" type="color" value={form.ambientColor} onChange={(event) => update('ambientColor', event.target.value)} />
          </label>
          <div className="ambient-swatches" role="group" aria-label="Ambient color presets">
            {[
              { name: 'Ocean', color: '#6497b1' }, { name: 'Lavender', color: '#9575cd' },
              { name: 'Rose', color: '#cc7d99' }, { name: 'Forest', color: '#609b80' },
              { name: 'Amber', color: '#c29a50' }, { name: 'Slate', color: '#7c899f' },
            ].map(preset => <button key={preset.name} type="button" aria-label={preset.name}
              aria-pressed={form.ambientColor.toLowerCase() === preset.color} style={{ backgroundColor: preset.color }}
              onClick={() => update('ambientColor', preset.color)} />)}
          </div>
          <p className="profile-image-hint">Preview instantly. Save to apply across the website.</p>
        </section>
        <p className="profile-image-hint">Only your name and profile photo are shared with other members.</p>
      </fieldset>
      {error && <p role="alert" className="notice-error mt-4">{error}</p>}
      {offline && <p role="status" className="notice-error mt-4">You’re offline. Keep this editor open and save when you reconnect.</p>}
      <div className="profile-editor-footer">
        <span role="status">{busy ? 'Saving…' : uploading ? 'Preparing image…' : dirty ? 'Unsaved changes' : ''}</span>
        <div>
          <button type="button" onClick={close} className="button-secondary" disabled={locked}>Cancel</button>
          <button type="submit" className="button-primary" disabled={!dirty || !form.displayName.trim() || locked || offline}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </div>
    </form>
  </Modal>
}
