import type { Firestore } from 'firebase/firestore'
import { createPostService, type PostOrganization } from './posts'

export interface CommunityStatistics extends PostOrganization {
  total: number
  resolved: number
}

export interface UserStatistics {
  total: number
  resolved: number
  communities: CommunityStatistics[]
}

export async function getUserStatistics(db: Firestore, uid: string): Promise<UserStatistics> {
  const service = createPostService(db, uid)
  const organizations = await service.listOrganizations()
  // Count the user's posts across all current communities, without downloading feeds.
  // Fail as a whole instead of presenting incomplete totals as a successful result.
  const communities = await Promise.all(organizations.map(async (organization) => ({
    ...organization,
    ...await service.getMyCounts(organization.id),
  })))
  communities.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
  const totals = communities.reduce((sum, community) => ({
    total: sum.total + community.total,
    resolved: sum.resolved + community.resolved,
  }), { total: 0, resolved: 0 })
  return { ...totals, communities }
}
