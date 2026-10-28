import { useEffect, useState } from 'react'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import { createPostService } from '../../services/posts'

interface ProfileStats {
  total: number
  resolved: number
  communities: number
  version: number
}

export default function useProfileStats() {
  const { user } = useAuth()
  const [stats, setStats] = useState<ProfileStats | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!user) return
    let active = true
    const service = createPostService(db, user.uid)
    service.listOrganizations().then(async (organizations) => {
      // Aggregate counts only: the profile never loads item documents or a feed.
      const counts = await Promise.all(organizations.map((org) => service.getMyCounts(org.id)))
      if (!active) return
      const totals = counts.reduce((sum, count) => ({
        total: sum.total + count.total,
        resolved: sum.resolved + count.resolved,
      }), { total: 0, resolved: 0 })
      setStats({ ...totals, communities: organizations.length, version })
      setError('')
    }).catch(() => {
      if (active) setError('Your statistics could not be loaded. Please try again.')
    })
    return () => { active = false }
  }, [user, version])

  return {
    stats,
    error,
    loading: (!stats || stats.version !== version) && !error,
    retry: () => { setError(''); setVersion((value) => value + 1) },
  }
}
