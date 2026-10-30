import { useEffect, useRef, useState, type FormEvent } from 'react'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import { createProfileService, profileLimits, type UserProfile } from '../../services/profiles'
import { prepareProfilePhoto } from '../../utils/profilePhoto'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'

export default function ProfileEditor({
  initial,
  onClose,
  onSaved,
}: {
  initial: UserProfile
  onClose: () => void
  onSaved: () => void
}) {
  const { user } = useAuth()
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)
  const dirty = Object.keys(profileLimits).some(
    (key) =>
      form[key as keyof UserProfile] !== initial[key as keyof UserProfile],
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function close() {
    if (
      !busy &&
      !photoBusy &&
      (!dirty || window.confirm('Discard your unsaved profile changes?'))
    )
      onClose()
  }
  function update(field: keyof UserProfile, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setError('')
  }
  async function photo(file?: File) {
    if (!file) return
    setPhotoBusy(true)
    setError('')
    try {
      update('photoURL', await prepareProfilePhoto(file))
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'This photo could not be opened.',
      )
    } finally {
      setPhotoBusy(false)
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!user || inFlight.current || photoBusy) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      await createProfileService(db, user.uid).saveProfile(form)
      onSaved()
    } catch {
      setError(
        'Your changes could not be saved. Check your connection and try again. Your edits are still here.',
      )
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return (
    <Modal title="Make yourself at home" onClose={close}>
      <form onSubmit={save}>
        <p className="mb-6 text-sm leading-6 text-muted-foreground">
          A familiar face. A little about you. Make this space yours.
        </p>
        <fieldset disabled={busy || photoBusy} className="space-y-5">
          <div className="flex items-center gap-5 rounded-2xl bg-background p-4">
            <Avatar
              name={form.displayName}
              photo={form.photoURL}
              className="size-20 text-2xl"
            />
            <div>
              <label
                className="button-secondary cursor-pointer"
                htmlFor="profile-photo"
              >
                <Icon name="camera" className="size-4" />
                {photoBusy ? 'Preparing photo…' : 'Upload photo'}
              </label>
              <input
                id="profile-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  void photo(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                JPG, PNG, or WebP. Up to 5 MB.
                <br />
                Photos are cropped to a square.
              </p>
              {form.photoURL && (
                <button
                  type="button"
                  onClick={() => update('photoURL', '')}
                  className="mt-2 text-xs font-semibold text-red-700"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>
          <label className="field-label" htmlFor="profile-name">
            Display name
            <input
              id="profile-name"
              className="form-input"
              autoComplete="nickname"
              required
              maxLength={80}
              value={form.displayName}
              onChange={(event) => update('displayName', event.target.value)}
            />
          </label>
          <label className="field-label" htmlFor="profile-bio">
            About you{' '}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
            <textarea
              id="profile-bio"
              className="form-input"
              rows={4}
              maxLength={500}
              placeholder="A little introduction, your interests, or what brings you here…"
              value={form.bio}
              onChange={(event) => update('bio', event.target.value)}
            />
            <span className="block text-right text-xs font-normal text-muted-foreground">
              {form.bio.length}/500
            </span>
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="field-label" htmlFor="profile-school">
              School
              <input
                id="profile-school"
                className="form-input"
                maxLength={120}
                placeholder="Where you learn"
                value={form.school}
                onChange={(event) => update('school', event.target.value)}
              />
            </label>
            <label className="field-label" htmlFor="profile-work">
              Workplace
              <input
                id="profile-work"
                className="form-input"
                maxLength={120}
                autoComplete="organization"
                placeholder="Where you work"
                value={form.workplace}
                onChange={(event) => update('workplace', event.target.value)}
              />
            </label>
          </div>
          <label className="field-label" htmlFor="profile-location">
            Location
            <input
              id="profile-location"
              className="form-input"
              maxLength={120}
              autoComplete="address-level2"
              placeholder="City or campus, not your home address"
              value={form.location}
              onChange={(event) => update('location', event.target.value)}
            />
          </label>
          <p className="flex gap-2 text-xs leading-5 text-muted-foreground">
            <Icon name="shield" className="mt-0.5 size-4 shrink-0" />
            Only your display name and photo are visible to other signed-in
            members. Your other details stay private. School and workplace
            details do not change organization membership.
          </p>
          {error && (
            <p role="alert" className="notice-error">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <button type="button" onClick={close} className="button-secondary">
              Cancel
            </button>
            <button
              className="button-primary"
              disabled={!form.displayName.trim() || busy || photoBusy}
            >
              {busy ? 'Saving…' : 'Save changes'}
              <Icon name="check" className="size-4" />
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}

