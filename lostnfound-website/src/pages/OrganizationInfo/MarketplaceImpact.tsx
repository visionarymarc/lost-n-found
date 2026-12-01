import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase/config'
import Icon from '../../components/Icon'

interface Impact {
  items_sold: number
  items_donated: number
  sale_proceeds_minor: number
  reported_contributions_minor: number
}
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export default function MarketplaceImpact({ orgId }: { orgId: string }) {
  const [impact, setImpact] = useState<Impact | null>()
  const [error, setError] = useState(false)
  useEffect(() => {
    // Members subscribe to one aggregate document. Report details stay private.
    return onSnapshot(doc(db, 'organizations', orgId, 'marketplace_stats', 'impact'), snap => {
      setImpact(snap.exists() ? snap.data() as Impact : null)
    }, () => setError(true))
  }, [orgId])
  return <section className="my-5 rounded-lg border border-border p-4">
    <h3 className="mb-2 flex items-center gap-2 font-semibold"><Icon name="heart" />Marketplace Impact</h3>
    {error ? <p role="alert">Marketplace totals could not be loaded.</p>
      : impact === undefined ? <p role="status">Loading marketplace totals…</p>
      : impact === null ? <p>No marketplace contributions have been reported yet.</p>
      : <dl className="grid grid-cols-2 gap-3 text-sm">
        {Object.entries({ 'Items sold': impact.items_sold, 'Free items donated': impact.items_donated,
          'Reported sale proceeds': usd.format(impact.sale_proceeds_minor / 100),
          'Self-reported charity contributions': usd.format(impact.reported_contributions_minor / 100),
        }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="text-lg font-semibold">{value}</dd></div>)}
      </dl>}
  </section>
}
