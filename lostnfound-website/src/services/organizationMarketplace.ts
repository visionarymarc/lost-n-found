import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase/config'

export interface UpdateMarketplaceAccessResponse {
  success: boolean
  organizationId: string
  marketplaceEnabled: boolean
}

const updateMarketplaceAccessCallable = httpsCallable<
  { organizationId: string; marketplaceEnabled: boolean },
  UpdateMarketplaceAccessResponse
>(functions, 'updateOrganizationMarketplaceAccess')

/**
 * Updates marketplace access (enable/disable) for an organization.
 * Only Moderators or Administrators of the organization can perform this action.
 */
export async function updateOrganizationMarketplaceAccess(
  organizationId: string,
  marketplaceEnabled: boolean,
): Promise<UpdateMarketplaceAccessResponse> {
  const result = await updateMarketplaceAccessCallable({
    organizationId,
    marketplaceEnabled,
  })
  return result.data
}
