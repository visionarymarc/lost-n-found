import { useEffect, useRef, useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Card from '../../components/Card'
import Logo from '../../components/Logo'
import './orgstyle.css'
import { useProfile } from '../../context/profile'
import Avatar from '../../components/Avatar'

export function OrgLayout({
    title,
    description,
    children,
    action,
}: {
    title: string
    description: string
    children: ReactNode
    action?: ReactNode
}) {
    const { profile } = useProfile()

    return (
        <div className="app-shell">
            <a className="app-skip" href="#app-main">
                Skip to content
            </a>

            <header className="app-header">
                <div className="app-header-inner">
                    <Link to="/loggedin">
                        <Logo size="sm" />
                    </Link>
                </div>
            </header>

            <div className="app-frame">
                <aside className="app-sidebar">
                    <Link to="/loggedin" className="app-back">
                        ← Back to Home
                    </Link>

                    <div className="app-person">
                        <Avatar
                            name={profile.displayName}
                            photo={profile.photoURL}
                            className="size-10 text-sm"
                        />
                        <div>
                            <strong>{profile.displayName}</strong>
                            <small>Administrator</small>
                        </div>
                    </div>
                </aside>

                <main id="app-main" className="app-main" tabIndex={-1}>
                    <div className="app-page-heading">
                        <div>
                            <h1>{title}</h1>
                            <p className="app-lead">{description}</p>
                        </div>
                        {action}
                    </div>

                    {children}

                    <footer className="app-footer">
                        Lost items. Found connections.
                        <span>
                            Lost<span className="text-accent">&</span>Found
                        </span>
                    </footer>
                </main>
            </div>
        </div>
    )
}

export function Badge({ children }: { children: ReactNode }) {
    return (
        <span className={`app-pill app-pill-${String(children).toLowerCase().replaceAll(' ', '-')}`}>
            {children}
        </span>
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
        <label className="app-field" htmlFor={id}>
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
        <label className="app-search">
            <span className="sr-only">{label}</span>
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
        <p role="status" className="app-feedback">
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
        <div className="app-stats">
            {items.map((item) => (
                <Card className="app-stat" key={item.label}>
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
        const fallback = document.getElementById('app-main')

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
            className="app-modal"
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
            <div className="app-modal-heading">
                <h2 id={titleId}>{title}</h2>
                <button
                    type="button"
                    className="app-icon-button"
                    aria-label="Close dialog"
                    onClick={onClose}
                >
                    ×
                </button>
            </div>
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
                className="app-form"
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
                <label className="app-field">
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

                <div className="app-actions">
                    <button className="app-button" type="submit">
                        {submitLabel}
                    </button>
                    <button
                        className="app-button secondary"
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
