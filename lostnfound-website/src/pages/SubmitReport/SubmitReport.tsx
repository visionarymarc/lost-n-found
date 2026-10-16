import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import Logo from '../../components/Logo'
import { useAuth } from '../../context/auth'
import type { ItemCategory } from '../../services/lostFound'

const categories: { value: ItemCategory; label: string }[] = [
  { value: 'electronics', label: 'Electronics' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'keys', label: 'Keys' },
  { value: 'bags', label: 'Bags' },
  { value: 'identification', label: 'Identification' },
  { value: 'other', label: 'Other' },
]
const controlClass = 'w-full rounded-(--radius) border border-border bg-white px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring'

export default function SubmitReport() {
  const { user, loading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const type = searchParams.get('type') === 'found' ? 'found' : 'lost'
  const [form, setForm] = useState({ title: '', description: '', category: '', location: '', occurredAt: '' })
  const [error, setError] = useState('')
  const [checked, setChecked] = useState(false)

  function update(field: keyof typeof form, value: string) {
    setForm(previous => ({ ...previous, [field]: value }))
    setError('')
    setChecked(false)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setChecked(false)
    for (const [field, label, max] of [
      ['title', 'Title', 120], ['description', 'Description', 2000], ['location', 'Location', 200],
    ] as const) {
      if (!form[field].trim() || form[field].trim().length > max) {
        setError(`${label} must contain 1–${max} characters.`)
        return
      }
    }
    const occurredAt = new Date(`${form.occurredAt}T00:00:00`)
    if (!Number.isFinite(occurredAt.getTime()) || occurredAt.getTime() > Date.now()) {
      setError('Choose a valid date that is today or earlier.')
      return
    }
    if (!categories.some(category => category.value === form.category)) {
      setError('Choose a category.')
      return
    }
    // UI-only pass: deliberately do not call the report service or persist data.
    setChecked(true)
  }

  if (loading) return <main className="grid min-h-screen place-items-center text-muted-foreground" role="status">Loading report form…</main>
  if (!user) return <Navigate to="/login" replace />

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-5">
          <Link to="/loggedin" aria-label="Lost and Found home"><Logo size="sm" /></Link>
          <Link to="/loggedin" className="text-sm font-semibold text-primary hover:underline">Back to home</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <h1 className="text-3xl text-primary">Report a {type} item</h1>
        <p className="mt-2 text-sm text-muted-foreground">Share a few details to help reconnect an item with its owner.</p>
        <Card className="mt-6 p-5 sm:p-8">
          <p id="report-preview-note" className="mb-6 rounded-lg bg-secondary p-4 text-sm text-primary">Form preview: reports are not saved or posted yet. Your entries will be cleared when you leave this page.</p>
          <form onSubmit={handleSubmit} aria-describedby="report-preview-note" className="flex flex-col gap-5">
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Report type</legend>
              <div className="flex flex-wrap gap-4">
                {(['lost', 'found'] as const).map(option => (
                  <label key={option} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-4 py-3 text-sm">
                    <input type="radio" name="report-type" value={option} checked={type === option} onChange={() => {
                      setSearchParams(previous => { previous.set('type', option); return previous }, { replace: true })
                      setChecked(false)
                      setError('')
                    }} className="accent-primary" />
                    {option === 'lost' ? 'I lost something' : 'I found something'}
                  </label>
                ))}
              </div>
            </fieldset>
            <FormField id="report-title" label="Item title" placeholder="e.g. Blue backpack" value={form.title} onChange={value => update('title', value)} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-description" className="text-sm font-medium">Description</label>
              <textarea id="report-description" required rows={5} maxLength={2000} value={form.description} onChange={event => update('description', event.target.value)} placeholder="Describe the item. Keep a unique detail private to help verify ownership." className={controlClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-category" className="text-sm font-medium">Category</label>
              <select id="report-category" required value={form.category} onChange={event => update('category', event.target.value)} className={controlClass}>
                <option value="" disabled>Select a category</option>
                {categories.map(category => <option key={category.value} value={category.value}>{category.label}</option>)}
              </select>
            </div>
            <FormField id="report-location" label={type === 'lost' ? 'Last seen location' : 'Found location'} placeholder="e.g. Library, second floor" value={form.location} onChange={value => update('location', value)} />
            <FormField id="report-date" label={type === 'lost' ? 'Date lost' : 'Date found'} type="date" value={form.occurredAt} onChange={value => update('occurredAt', value)} />
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            {checked && <p role="status" className="rounded-lg bg-secondary p-4 text-sm text-primary">Your report details passed validation. Nothing has been saved or posted.</p>}
            <div className="flex flex-wrap items-center gap-4">
              <button type="submit" className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Submit report (preview)</button>
              <Link to="/loggedin" className="text-sm font-semibold text-primary hover:underline">Cancel</Link>
            </div>
          </form>
        </Card>
      </main>
    </div>
  )
}
