import type useProfileActivity from './useProfileActivity'
import type { ProfileView } from './useProfileActivity'

export default function ProfileStats({ activity, view, onChange }: {
  activity: ReturnType<typeof useProfileActivity>
  view: ProfileView
  onChange: (view: ProfileView) => void
}) {
  const { stats } = activity
  const values = [
    { id: 'all', label: 'Your posts', value: stats?.total },
    { id: 'active', label: 'Active posts', value: stats ? stats.total - stats.resolved : undefined },
    { id: 'resolved', label: 'Resolved', value: stats?.resolved },
    { id: 'communities', label: 'Communities', value: stats?.organizations.length },
  ] as const
  return (
    <section aria-label="Profile statistics">
      <div className="profile-stats profile-stat-filters" role="group" aria-label="Show profile activity">
        {values.map(stat => <button key={stat.id} type="button" aria-pressed={view === stat.id}
          aria-controls="profile-activity" onClick={() => onChange(stat.id)}>
          <strong>{stat.value ?? '—'}</strong><span>{stat.label}</span>
        </button>)}
      </div>
    </section>
  )
}
