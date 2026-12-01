import { createContext, useContext } from 'react'
import type { Organization } from '../services/lostFound'

export interface OrganizationContextValue {
  organizations: Organization[]
  activeOrganizationId: string | null
  activeOrganization: Organization | null
  isMarketplaceEnabled: boolean
  loading: boolean
  setActiveOrganizationId: (id: string | null) => void
  refreshOrganizations: () => Promise<void>
}

export const OrganizationContext = createContext<OrganizationContextValue | null>(null)

export function useOrganization() {
  const context = useContext(OrganizationContext)
  if (!context) {
    throw new Error('useOrganization must be used within OrganizationProvider')
  }
  return context
}
