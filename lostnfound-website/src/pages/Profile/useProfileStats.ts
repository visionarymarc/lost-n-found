import { useEffect, useState } from 'react'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import { getUserStatistics, type UserStatistics } from '../../services/statistics'

export default function useProfileStats() {
  const { user } = useAuth()
  const uid = user?.uid
  const [result, setResult] = useState<{
    uid: string
    version: number
    stats?: UserStatistics
    error?: string
  } | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!uid) return
    let active = true
    getUserStatistics(db, uid).then((stats) => {
      if (active) setResult({ uid, version, stats })
    }).catch(() => {
      if (active) setResult({ uid, version, error: 'Your statistics could not be loaded. Please try again.' })
    })
    return () => { active = false }
  }, [uid, version])

  const current = result?.uid === uid && result?.version === version ? result : null
  return {
    stats: current?.stats,
    error: current?.error,
    loading: Boolean(uid) && !current,
    retry: () => setVersion((value) => value + 1),
  }
}
