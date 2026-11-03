import { useRef, useState, type FormEvent } from 'react'
import { useAuth } from '../../context/auth'
import { db } from '../../firebase/config'
import { defaultProfilePictures, saveProfilePicture } from '../../services/profilePictures'
import { prepareProfilePhoto } from '../../utils/profilePhoto'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'

export default function ProfilePicturePicker({ name, picture, onClose, onSaved }: {
  name: string
  picture: string
  onClose: () => void
  onSaved: () => void
}) {
  const { user } = useAuth()
  const [selected, setSelected] = useState(picture)
  const [custom, setCustom] = useState(picture.startsWith('data:image/') ? picture : '')
  const [preparing, setPreparing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const busy = useRef(false)
  const preset = defaultProfilePictures.find((avatar) => avatar.src === selected)

  function close() {
    if (!busy.current) onClose()
  }
  async function upload(file?: File) {
    if (!file || busy.current) return
    busy.current = true
    setPreparing(true)
    setError('')
    try {
      const photo = await prepareProfilePhoto(file)
      setCustom(photo)
      setSelected(photo)
    } catch (failure) {
      setError(failure instanceof Error && failure.name !== 'EncodingError'
        ? failure.message : 'This image could not be opened. Try another photo.')
    } finally {
      busy.current = false
      setPreparing(false)
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!user || busy.current || !selected || selected === picture) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await saveProfilePicture(db, user.uid, selected)
      onSaved()
    } catch {
      setError('Your picture could not be saved. Please try again. Your selection is still here.')
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  return <Modal title="Choose your picture" onClose={close}>
    <form onSubmit={save} className="picture-picker">
      <p className="picture-intro">Choose a landscape or upload your own picture.</p>
      <div className="picture-preview">
        <Avatar name={name} photo={selected} className="size-20 text-2xl" />
        <div><strong>{name}</strong><p>{preset ? 'Default landscape' : selected === custom && custom ? 'Your uploaded photo' : 'Your current picture'}</p></div>
      </div>
      <fieldset disabled={preparing || saving}>
        <legend>Choose a default</legend>
        <div className="picture-options">
          {defaultProfilePictures.map((avatar) => <label className="picture-option" key={avatar.src}>
            <input type="radio" name="profile-picture" value={avatar.src} aria-label={avatar.name} checked={selected === avatar.src} onChange={() => { setSelected(avatar.src); setError('') }} />
            <span className="picture-option-image"><img src={avatar.src} alt="" /><span className="picture-option-check"><Icon name="check" className="size-3" /></span></span>
          </label>)}
        </div>
      </fieldset>
      <fieldset disabled={preparing || saving} className="picture-upload">
        <legend>Or upload your own</legend>
        <div>
          {custom && <label className="picture-option picture-custom-option">
            <input type="radio" name="profile-picture" value="custom" checked={selected === custom} onChange={() => { setSelected(custom); setError('') }} />
            <span className="picture-option-image"><img src={custom} alt="" /></span><span className="sr-only">Use uploaded photo</span>
          </label>}
          <button type="button" className="button-secondary" onClick={() => fileInput.current?.click()}><Icon name="camera" className="size-4" />{preparing ? 'Preparing photo…' : 'Upload a photo'}</button>
          <input ref={fileInput} aria-label="Upload a profile picture" type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = '' }} />
        </div>
        <p>JPG, PNG, or WebP, up to 5 MB. Your photo will be cropped to a square.</p>
      </fieldset>
      {(preparing || saving) && <p role="status" className="sr-only">{preparing ? 'Preparing your photo' : 'Saving your picture'}</p>}
      {error && <p role="alert" className="notice-error">{error}</p>}
      <div className="picture-picker-actions">
        <button type="button" className="button-secondary" onClick={close} disabled={preparing || saving}>Cancel</button>
        <button type="submit" className="button-primary" disabled={preparing || saving || !selected || selected === picture}>{saving ? 'Saving…' : 'Save picture'}<Icon name="check" className="size-4" /></button>
      </div>
    </form>
  </Modal>
}
