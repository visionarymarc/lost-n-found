import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from './auth'
import { db } from '../firebase/config'
import { createLostFoundService, type Organization } from '../services/lostFound'
import { OrganizationContext } from './organization'

const STORAGE_KEY = 'active_organization_id'

export default function OrganizationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [rawSelectedId, setRawSelectedId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(false)

  const fetchOrganizations = useCallback(async () => {
    if (!user) {
      setOrganizations([])
      return
    }
    setLoading(true)
    try {
      const orgs = await createLostFoundService(db, user.uid).getMyOrganizations()
      setOrganizations(orgs)
    } catch (err) {
      console.error('Failed to load user organizations:', err)
      setOrganizations([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    let active = true
    if (!user) {
      return
    }
    createLostFoundService(db, user.uid)
      .getMyOrganizations()
      .then((orgs) => {
        if (active) {
          setOrganizations(orgs)
        }
      })
      .catch((err) => {
        console.error('Failed to load user organizations:', err)
      })
    return () => {
      active = false
    }
  }, [user])

  const setActiveOrganizationId = useCallback((id: string | null) => {
    setRawSelectedId(id)
    try {
      if (id) {
        localStorage.setItem(STORAGE_KEY, id)
      } else {
        localStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // ignore
    }
  }, [])

  const activeOrganization = useMemo(() => {
    if (organizations.length === 0) return null
    if (rawSelectedId) {
      const found = organizations.find((o) => o.id === rawSelectedId)
      if (found) return found
    }
    return organizations[0] ?? null
  }, [rawSelectedId, organizations])

  const activeOrganizationId = useMemo(() => {
    return activeOrganization?.id ?? null
  }, [activeOrganization])

  const isMarketplaceEnabled = useMemo(() => {
    if (!activeOrganization) return true
    return activeOrganization.marketplace_enabled !== false
  }, [activeOrganization])

  const value = useMemo(
    () => ({
      organizations,
      activeOrganizationId,
      activeOrganization,
      isMarketplaceEnabled,
      loading,
      setActiveOrganizationId,
      refreshOrganizations: fetchOrganizations,
    }),
    [
      organizations,
      activeOrganizationId,
      activeOrganization,
      isMarketplaceEnabled,
      loading,
      setActiveOrganizationId,
      fetchOrganizations,
    ],
  )

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}
