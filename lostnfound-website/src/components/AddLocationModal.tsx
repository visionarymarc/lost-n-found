import { useState, type FormEvent } from 'react'
import Modal from './Modal'
import FormField from './FormField'
import Icon from './Icon'
import { addLocation } from '../services/locations'
import { FirebaseError } from 'firebase/app'

interface AddLocationModalProps {
  organizationId: string
  organizationName?: string
  onClose: () => void
  onSuccess: (newLocationName: string) => void
}

export default function AddLocationModal({
  organizationId,
  organizationName,
  onClose,
  onSuccess,
}: AddLocationModalProps) {
  const [building, setBuilding] = useState('')
  const [floor, setFloor] = useState('')
  const [room, setRoom] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Build the unified location string from building, floor, and room number
  const parts = [
    building.trim(),
    floor.trim() ? (floor.trim().toLowerCase().startsWith('floor') ? floor.trim() : `Floor ${floor.trim()}`) : '',
    room.trim() ? (room.trim().toLowerCase().startsWith('room') ? room.trim() : `Room ${room.trim()}`) : '',
  ].filter(Boolean)

  const composedLocationName = parts.join(', ')

  function getErrorMessage(err: unknown): string {
    if (err instanceof FirebaseError) {
      if (err.message.includes('already exists') || err.code === 'already-exists') {
        return 'A location with this name already exists in this organization.'
      }
      if (err.message.includes('permission-denied') || err.code === 'permission-denied') {
        return 'You do not have permission to add locations for this organization.'
      }
      return err.message
    }
    if (err instanceof Error) {
      return err.message
    }
    return 'Unable to save location. Please try again.'
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return

    if (!building.trim()) {
      setError('Please provide a building name.')
      return
    }

    if (!composedLocationName) {
      setError('Please enter at least a building name.')
      return
    }

    if (composedLocationName.length > 100) {
      setError('Combined location name must not exceed 100 characters.')
      return
    }

    setBusy(true)
    setError('')

    try {
      await addLocation(organizationId, composedLocationName)
      onSuccess(composedLocationName)
      onClose()
    } catch (caught) {
      setError(getErrorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Add organization location"
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <p className="text-sm leading-6 text-muted-foreground">
        Add a campus or workplace location for{' '}
        <strong>{organizationName || 'your organization'}</strong>. Members can
        select these locations when creating lost and found reports.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <FormField
          id="location-building"
          label="Building name"
          placeholder="e.g. Science Center, Campus Library, Student Hall"
          value={building}
          onChange={(val) => {
            setBuilding(val)
            setError('')
          }}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="location-floor"
            label="Floor (optional)"
            placeholder="e.g. 2, 2nd, Ground"
            value={floor}
            onChange={(val) => {
              setFloor(val)
              setError('')
            }}
            required={false}
          />

          <FormField
            id="location-room"
            label="Exact room number (optional)"
            placeholder="e.g. 204, B12, Suite 100"
            value={room}
            onChange={(val) => {
              setRoom(val)
              setError('')
            }}
            required={false}
          />
        </div>

        {composedLocationName && (
          <div className="rounded-(--radius) border border-border bg-card/60 p-3.5">
            <span className="eyebrow block text-xs">Location Name Preview</span>
            <div className="mt-1.5 flex items-center gap-2 text-sm font-medium text-primary">
              <Icon name="pin" className="size-4 shrink-0" />
              <span>{composedLocationName}</span>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            className="button-secondary"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="button-primary"
            disabled={busy || !building.trim()}
          >
            {busy ? (
              <>
                <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                Adding location…
              </>
            ) : (
              <>
                <Icon name="plus" className="size-4 mr-1.5" />
                Add location
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  )
}
