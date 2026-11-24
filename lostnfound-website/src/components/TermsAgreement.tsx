import { useId, useRef, useState } from 'react'
import Modal from './Modal'
import {
  GENERAL_TOS,
  GENERAL_TOS_ENFORCEMENT,
  MARKETPLACE_TOS,
  MARKETPLACE_TOS_ENFORCEMENT,
  TOS_VERSION,
} from '../constants/termsOfService'

interface TermsAgreementProps {
  variant: 'general' | 'marketplace'
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  error?: string
}

export default function TermsAgreement({
  variant,
  checked,
  onChange,
  disabled = false,
  error,
}: TermsAgreementProps) {
  const id = useId()
  const openerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const marketplace = variant === 'marketplace'
  const title = marketplace ? 'Marketplace Terms of Service' : 'Terms of Service'
  const rules = marketplace ? MARKETPLACE_TOS : GENERAL_TOS
  const enforcement = marketplace ? MARKETPLACE_TOS_ENFORCEMENT : GENERAL_TOS_ENFORCEMENT

  function closeDialog() {
    setOpen(false)
    // The shared Modal unmounts on close; restore focus after it leaves the top layer.
    requestAnimationFrame(() => openerRef.current?.focus())
  }

  return (
    <div>
      <div className="flex items-start gap-3 text-sm text-foreground">
        <input
          id={id}
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 accent-primary"
          checked={checked}
          disabled={disabled}
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.checked)}
        />
        <div>
          <label htmlFor={id}>I have read and agree to the {title}.</label>{' '}
          <button
            ref={openerRef}
            type="button"
            className="text-primary underline underline-offset-2 cursor-pointer"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            Read {title}
          </button>
        </div>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="notice-error mt-2 text-sm">{error}</p>}
      {open && (
        <Modal title={title} onClose={closeDialog}>
          <p className="mb-4 text-sm text-muted-foreground">Version {TOS_VERSION}</p>
          <p className="mb-5 text-sm text-muted-foreground">
            {marketplace
              ? 'These terms supplement the general LostNFound Terms of Service when transferring eligible, unclaimed found items to the marketplace.'
              : 'These terms apply to all LostNFound users, including organization administrators and moderators.'}
          </p>
          <ul className="space-y-5">
            {rules.map((rule) => (
              <li key={rule.id}>
                <h3 className="text-lg text-primary">{rule.id} — {rule.title}</h3>
                {!rule.enforceable && <p className="text-sm text-muted-foreground">Advisory recommendation</p>}
                <p className="mt-1 text-sm leading-relaxed">{rule.description}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{enforcement}</p>
          <button type="button" className="button-primary mt-6" onClick={closeDialog}>Done</button>
        </Modal>
      )}
    </div>
  )
}
