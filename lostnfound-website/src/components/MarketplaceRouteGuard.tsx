import { type ReactNode } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useOrganization } from '../context/organization'

export default function MarketplaceRouteGuard({ children }: { children: ReactNode }) {
  const { organizations, isMarketplaceEnabled, loading } = useOrganization()
  const { organizationId } = useParams<{ organizationId?: string }>()

  if (loading && organizations.length === 0) {
    return (
      <div className="grid min-h-[60vh] place-items-center" role="status">
        <div className="text-center">
          <span className="loading-spinner" />
          <p className="mt-4 text-sm text-muted-foreground">Checking marketplace access…</p>
        </div>
      </div>
    )
  }

  // If a specific organizationId is in the URL parameter, check that organization directly
  if (organizationId) {
    const targetOrg = organizations.find((o) => o.id === organizationId)
    if (targetOrg && targetOrg.marketplace_enabled === false) {
      return <Navigate to="/loggedin" replace />
    }
  }

  // Otherwise check the user's active/selected organization
  if (!isMarketplaceEnabled) {
    return <Navigate to="/loggedin" replace />
  }

  return <>{children}</>
}
