import { useState, type FormEvent } from 'react'
import Modal from './Modal'

import {
  temporarilyBanMember,
} from '../services/organizationManagement'

import type {
  OrganizationMember,
} from '../services/organizationService'

interface TemporaryBanModalProps {
  organizationId: string
  member: OrganizationMember
  onClose: () => void
  onSuccess: () => void
}

export default function TemporaryBanModal({
  organizationId,
  member,
  onClose,
  onSuccess,
}: TemporaryBanModalProps) {
  const [duration, setDuration] = useState('24')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const hours = Number(duration)

  const validDuration =
    Number.isInteger(hours) &&
    hours >= 1 &&
    hours <= 720

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (submitting) return

    setError('')

    if (!validDuration) {
      setError('Enter between 1 and 720 whole hours.')
      return
    }

    if (!reason.trim() || reason.trim().length > 1000) {
      setError('Enter a valid suspension reason.')
      return
    }

    setSubmitting(true)

    try {
      await temporarilyBanMember(
        organizationId,
        member.user_id,
        hours,
        reason.trim(),
      )
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to suspend this member.',
      )
      setSubmitting(false)
      return
    }

    setSubmitting(false)
    onSuccess()
  }

  return (
    <Modal
      title="Temporarily suspend member"
      onClose={() => {
        if (!submitting) onClose()
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <div>
          <p className="text-sm text-muted-foreground">
            Selected member
          </p>

          <p className="font-semibold">
            {member.first_name} {member.last_name}
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="suspension-duration">
            Duration (hours)
          </label>

          <input
            id="suspension-duration"
            type="number"
            min={1}
            max={720}
            step={1}
            value={duration}
            onChange={(event) =>
              setDuration(event.target.value)
            }
            disabled={submitting}
            required
            className="w-full rounded-lg border border-secondary bg-transparent p-3"
          />

          <div className="flex flex-wrap gap-2">
            {[1, 6, 12, 24, 48, 168].map((value) => (
              <button
                key={value}
                type="button"
                className="button-secondary"
                disabled={submitting}
                onClick={() => setDuration(String(value))}
              >
                {value}h
              </button>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            Enter a whole number of hours, up to 30 days.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="suspension-reason">
            Reason
          </label>

          <textarea
            id="suspension-reason"
            value={reason}
            onChange={(event) =>
              setReason(event.target.value)
            }
            maxLength={1000}
            rows={4}
            required
            disabled={submitting}
            placeholder="Explain why this member is being suspended."
            className="w-full rounded-lg border border-secondary bg-transparent p-3"
          />

          <p className="text-xs text-muted-foreground">
            {reason.length}/1000
          </p>
        </div>

        {validDuration && (
          <p className="text-sm text-muted-foreground">
            This member will be suspended for {hours}{' '}
            {hours === 1 ? 'hour' : 'hours'}.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="button-secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              submitting ||
              !validDuration ||
              !reason.trim()
            }
            className="button-primary"
          >
            {submitting
              ? 'Suspending...'
              : 'Suspend member'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
