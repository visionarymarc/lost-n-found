import { useRef, useState, type FormEvent } from 'react'
import Modal from '../../components/Modal'
import { closeMarketplaceListing, marketplaceError, type MarketplaceListing, type TransactionReport } from '../../services/marketplace'

const field = 'mt-1 w-full rounded-lg border border-border bg-card px-3 py-2'
const today = () => new Date().toISOString().slice(0, 10)

// Parse the decimal string as cents so fractional cents never reach Firestore.
function minorUnits(value: string) {
  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(value)) throw new Error('Enter a USD amount up to 999,999.99 with at most two decimal places.')
  const [whole, fraction = ''] = value.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

export default function TransactionReportForm({ listing, onClose, onSaved }: {
  listing: MarketplaceListing
  onClose: () => void
  onSaved: () => void
}) {
  const sale = listing.listing_type === 'sale'
  const [date, setDate] = useState(today)
  const [price, setPrice] = useState('')
  const [amount, setAmount] = useState('')
  const [charity, setCharity] = useState('')
  const [status, setStatus] = useState<TransactionReport['donation_status']>('none')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending.current) return
    setError('')
    let report: TransactionReport
    try {
      const proceeds = sale ? minorUnits(price) : 0
      const donation = status !== 'none' ? minorUnits(amount) : 0
      if (sale && proceeds === 0) throw new Error('Enter a positive sale amount.')
      if (status !== 'none' && (!donation || donation > proceeds || !charity.trim())) {
        throw new Error('Enter a charity and a positive contribution within the sale amount.')
      }
      report = { sale_amount_minor: proceeds, donated_amount_minor: donation, donation_status: status,
        charity_name: status === 'none' ? '' : charity.trim(), transaction_date: date, notes: notes.trim() }
    } catch (cause) {
      setError((cause as Error).message)
      return
    }
    pending.current = true
    setBusy(true)
    try {
      await closeMarketplaceListing({ organizationId: listing.organizationId, listingId: listing.id, status: 'completed', report })
      onSaved()
    } catch (cause) {
      setError(marketplaceError(cause))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  return <Modal title="Complete marketplace transaction" onClose={() => { if (!pending.current) onClose() }}>
    <p className="mb-4"><strong>{listing.title}</strong> · {sale ? 'Sale' : 'Free item donation'}</p>
    <form onSubmit={submit}><fieldset disabled={busy} className="flex flex-col gap-4">
      <label>Transaction date<input className={field} type="date" required max={today()} value={date} onChange={e => setDate(e.target.value)} /></label>
      {sale && <>
        <label>Sale amount (USD)<input className={field} inputMode="decimal" required value={price} onChange={e => setPrice(e.target.value)} /></label>
        <label>Charitable proceeds<select className={field} value={status} onChange={e => setStatus(e.target.value as TransactionReport['donation_status'])}>
          <option value="none">No contribution</option><option value="pledged">Pledged</option><option value="reported">Donated (self-reported)</option>
        </select></label>
        {status !== 'none' && <>
          <label>Contribution amount (USD)<input className={field} inputMode="decimal" required value={amount} onChange={e => setAmount(e.target.value)} /></label>
          <label>Charity name (self-reported)<input className={field} maxLength={120} required value={charity} onChange={e => setCharity(e.target.value)} /></label>
        </>}
      </>}
      <label>Notes (optional)<textarea className={field} maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></label>
      <p className="text-sm text-muted-foreground">Submitting closes the listing and adds this transaction to your organization’s totals.</p>
      {error && <p role="alert" className="notice-error">{error}</p>}
      <button type="submit" className="button-primary">{busy ? 'Saving…' : 'Submit report and complete'}</button>
    </fieldset></form>
  </Modal>
}
