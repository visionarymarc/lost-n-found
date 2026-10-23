import { useEffect, useRef, useId, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import Card from '../../../components/Card'
import Logo from '../../../components/Logo'
import FeedIcon from '../../LoggedInPage/components/FeedIcon'
import {
  features,
  formatDate,
  type PreviewPost,
  type ItemIcon,
} from '../data/mockData'
import '../preview.css'

export function PreviewLayout({
  title,
  description,
  eyebrow = 'Sprint 3 · Design exploration',
  children,
  action,
}: {
  title: string
  description: string
  eyebrow?: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="preview-app">
      <a className="preview-skip" href="#preview-main">
        Skip to content
      </a>
      <header className="preview-header">
        <div className="preview-header-inner">
          <Link to="/preview" aria-label="Lost and Found preview gallery">
            <Logo size="sm" />
          </Link>
          <span className="preview-badge">UI Preview / Mock Data</span>
        </div>
      </header>
      <div className="preview-frame">
        <aside className="preview-sidebar">
          <Link to="/preview" className="preview-back">
            ← Preview gallery
          </Link>
          <p className="preview-eyebrow">Explore the possibilities</p>
          <nav aria-label="Prototype navigation">
            {features.map((feature) => (
              <NavLink key={feature.slug} to={`/preview/${feature.slug}`}>
                <FeedIcon name={feature.icon} />
                <span>{feature.name}</span>
              </NavLink>
            ))}
          </nav>
          <div className="preview-sidebar-note">
            <span className="preview-gold-dot" />
            <h2>
              A little community.
              <br />A lot of possibility.
            </h2>
            <p>Seven ideas for what comes next. Built for conversation.</p>
          </div>
          <div className="preview-person">
            <span className="preview-avatar">AM</span>
            <div>
              <strong>Alex Morgan</strong>
              <small>Demo account</small>
            </div>
          </div>
        </aside>
        <main id="preview-main" className="preview-main" tabIndex={-1}>
          <div className="preview-page-heading">
            <div>
              <p className="preview-eyebrow">{eyebrow}</p>
              <h1>{title}</h1>
              <p className="preview-lead">{description}</p>
            </div>
            {action}
          </div>
          <div className="preview-notice">
            An interactive UI study. All people and items are fictional; changes
            reset when you leave this page. Nothing is sent or saved to an
            account.
          </div>
          {children}
          <footer className="preview-footer">
            Lost items. Found connections.
            <span>
              Lost<span className="text-accent">&</span>Found · Sprint 3
            </span>
          </footer>
        </main>
      </div>
    </div>
  )
}
export function Badge({ children }: { children: ReactNode }) {
  return (
    <span
      className={`preview-pill preview-pill-${String(children).toLowerCase().replaceAll(' ', '-')}`}
    >
      {children}
    </span>
  )
}
export function EmptyState({
  title = 'Nothing here just yet',
  description,
  onReset,
  resetLabel = 'Clear filters',
}: {
  title?: string
  description: string
  onReset?: () => void
  resetLabel?: string
}) {
  return (
    <Card className="preview-empty">
      <FeedIcon name="search" className="size-8" />
      <h2>{title}</h2>
      <p>{description}</p>
      {onReset && (
        <button className="preview-button" onClick={onReset}>
          {resetLabel}
        </button>
      )}
    </Card>
  )
}
export function ItemArt({
  icon,
  label,
  warm = false,
}: {
  icon: ItemIcon
  label: string
  warm?: boolean
}) {
  return (
    <div
      className={`preview-item-art ${warm ? 'warm' : ''}`}
      role="img"
      aria-label={`${label} — illustration placeholder`}
    >
      <div className="preview-art-circle">
        <FeedIcon name={icon} className="size-16" />
      </div>
      <span>Item illustration</span>
    </div>
  )
}
export function PostCard({
  post,
  children,
}: {
  post: PreviewPost
  children?: ReactNode
}) {
  return (
    <Card className="preview-post-card">
      <ItemArt
        icon={post.icon}
        label={post.title}
        warm={post.type === 'Lost'}
      />
      <div className="preview-card-body">
        <div className="preview-row">
          <Badge>{post.type}</Badge>
          <Badge>{post.status}</Badge>
        </div>
        <h2>
          <Link to={`/preview/post-details?id=${post.id}`}>{post.title}</Link>
        </h2>
        <p className="preview-clamp">{post.description}</p>
        <p className="preview-meta">
          <FeedIcon name="pin" className="size-4" />
          {post.location}
        </p>
        <div className="preview-card-meta">
          <span>{post.category}</span>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </div>
        {children && <div className="preview-actions">{children}</div>}
      </div>
    </Card>
  )
}
export function FilterTabs({
  value,
  onChange,
  options = ['All', 'Lost', 'Found'],
  label = 'Post type',
}: {
  value: string
  onChange: (value: string) => void
  options?: string[]
  label?: string
}) {
  return (
    <div className="preview-tabs" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}
export function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
}) {
  const id = useId()
  return (
    <label className="preview-field" htmlFor={id}>
      <span>{label}</span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
export function Search({
  value,
  onChange,
  label = 'Search items',
  placeholder = 'Search items, locations, or keywords…',
}: {
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
}) {
  return (
    <label className="preview-search">
      <span className="sr-only">{label}</span>
      <FeedIcon name="search" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  )
}
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="preview-feedback">
      {children}
    </p>
  )
}
export function Stats({
  items,
}: {
  items: { label: string; value: number | string; detail?: string }[]
}) {
  return (
    <div className="preview-stats">
      {items.map((item) => (
        <Card className="preview-stat" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          {item.detail && <small>{item.detail}</small>}
        </Card>
      ))}
    </div>
  )
}
// Native dialog traps focus; explicitly restore it when React removes the dialog.
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const fallback = document.getElementById('preview-main')
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (opener?.isConnected) opener.focus()
      else if (fallback?.isConnected) fallback.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="preview-modal"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]',
          ),
        ).filter((element) => element.getClientRects().length > 0)
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="preview-modal-heading">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="preview-icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <p className="preview-modal-note">
        UI Preview / Mock Data · Local demonstration only
      </p>
      {children}
    </dialog>
  )
}
export function MessageDialog({
  title,
  label = 'Your message',
  submitLabel,
  onClose,
  onSubmit,
}: {
  title: string
  label?: string
  submitLabel: string
  onClose: () => void
  onSubmit: (message: string) => void
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <form
        className="preview-form"
        onSubmit={(event) => {
          event.preventDefault()
          const message = String(
            new FormData(event.currentTarget).get('message') || '',
          ).trim()
          const field = event.currentTarget.elements.namedItem(
            'message',
          ) as HTMLTextAreaElement
          field.setCustomValidity(
            message.length < 10
              ? 'Please enter at least 10 non-padding characters.'
              : '',
          )
          if (field.reportValidity()) onSubmit(message)
        }}
      >
        <label className="preview-field">
          <span>{label}</span>
          <textarea
            name="message"
            required
            minLength={10}
            maxLength={1000}
            onInput={(event) => event.currentTarget.setCustomValidity('')}
            rows={5}
            placeholder="Share a few helpful details (at least 10 characters)."
          />
        </label>
        <p className="preview-muted">
          This message stays in the demo. No one will be contacted.
        </p>
        <div className="preview-actions">
          <button className="preview-button" type="submit">
            {submitLabel}
          </button>
          <button
            className="preview-button secondary"
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  )
}
