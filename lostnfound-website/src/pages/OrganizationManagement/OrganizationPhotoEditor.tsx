import { useEffect, useRef, useState } from 'react'
import { doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { prepareOrganizationPhoto } from '../../utils/profilePhoto'
import OrganizationAvatar from '../../components/OrganizationAvatar'
import Icon from '../../components/Icon'
import Card from '../../components/Card'

export default function OrganizationPhotoEditor({ organizationId, name }: { organizationId: string; name: string }) {
  const [savedPhoto, setSavedPhoto] = useState('')
  const [draft, setDraft] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [version, setVersion] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)
  const photo = draft ?? savedPhoto
  const dirty = draft !== null && draft !== savedPhoto

  useEffect(() => onSnapshot(doc(db, 'organizations', organizationId), snapshot => {
    setSavedPhoto(snapshot.get('logoURL') ?? '')
    setLoading(false)
    setError('')
  }, () => {
    setLoading(false)
    setError('The organization photo could not be loaded.')
  }), [organizationId, version])

  async function prepare(file?: File) {
    if (!file || inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    setSaved(false)
    try { setDraft(await prepareOrganizationPhoto(file)) }
    catch (error) { setError(error instanceof Error ? error.message : 'This image could not be opened.') }
    finally { inFlight.current = false; setBusy(false) }
  }

  async function save() {
    if (!dirty || inFlight.current) return
    if (!navigator.onLine) { setError('You’re offline. Reconnect and try again.'); return }
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      await updateDoc(doc(db, 'organizations', organizationId), { logoURL: photo })
      setSavedPhoto(photo)
      setDraft(null)
      setSaved(true)
    } catch {
      setError('The photo could not be saved. Check your connection and administrator access, then try again.')
    } finally { inFlight.current = false; setBusy(false) }
  }

  return <Card className="app-panel organization-photo-editor">
    <section aria-label="Organization photo" aria-busy={loading || busy}>
      <h2>Organization photo</h2>
      <p className="organization-photo-hint">Your logo or photo appears wherever members see your organization.</p>
      <div className="organization-photo-controls">
        <OrganizationAvatar name={name} photo={photo} className="organization-avatar-large" />
        <div>
          <button type="button" className="button-secondary" disabled={loading || busy} onClick={() => input.current?.click()}>
            <Icon name="camera" className="size-4" />Upload photo
          </button>
          <p className="organization-photo-hint">JPG, PNG, or WebP · Up to 5 MB</p>
          {photo && <button type="button" className="text-sm text-primary underline" disabled={loading || busy}
            onClick={() => { setDraft(''); setSaved(false); setError('') }}>Remove photo</button>}
        </div>
      </div>
      <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-label="Upload organization photo"
        accept="image/jpeg,image/png,image/webp" disabled={loading || busy}
        onChange={event => { void prepare(event.target.files?.[0]); event.target.value = '' }} />
      {error && <p role="alert" className="notice-error mt-4">{error} {!dirty && <button type="button" className="underline"
        onClick={() => { setLoading(true); setVersion(value => value + 1) }}>Retry</button>}</p>}
      {saved && <p role="status" className="notice-success mt-4">Organization photo saved.</p>}
      {(dirty || busy) && <div className="app-actions mt-4">
        <button type="button" className="button-primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Please wait…' : 'Save photo'}</button>
        <button type="button" className="button-secondary" disabled={busy} onClick={() => { setDraft(null); setError('') }}>Cancel</button>
      </div>}
    </section>
  </Card>
}
