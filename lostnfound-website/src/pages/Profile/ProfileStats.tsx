import useProfileStats from './useProfileStats'

export default function ProfileStats() {
  const { stats, loading, error, retry } = useProfileStats()
  const values = [
    { label: 'Your posts', value: stats?.total },
    { label: 'Active posts', value: stats ? stats.total - stats.resolved : undefined },
    { label: 'Resolved', value: stats?.resolved },
    { label: 'Communities', value: stats?.communities },
  ]
  return (
    <section aria-label="Profile statistics" aria-busy={loading}>
      <dl className="profile-stats">
        {values.map((stat) => <div key={stat.label}>
          <dt>{stat.label}</dt>
          <dd><strong>{loading || error ? '—' : stat.value}</strong></dd>
        </div>)}
      </dl>
      {loading && <p role="status" className="sr-only">Loading your statistics…</p>}
      {error && <p role="alert" className="notice-error mx-6 mb-6">
        {error} <button type="button" onClick={retry} className="font-semibold underline">Retry statistics</button>
      </p>}
    </section>
  )
}
