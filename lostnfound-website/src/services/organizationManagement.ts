import {
  collection,
  getDocs,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase/config'

export interface OrgMember {
  id: string
  user_id: string
  first_name?: string
  last_name?: string
  displayName?: string
  role: string
  active: boolean
  banned?: boolean
  profile_picture?: string
  suspended_until?: Timestamp | null
  suspended_at?: Timestamp | null
  suspension_reason?: string
  suspended_by?: string
}

export const AVAILABLE_ROLES = [
  'User',
  'Manager',
  'Moderator',
  'Administrator',
] as const

export type OrgRole = (typeof AVAILABLE_ROLES)[number]

/**
 * List all members of an organization.
 * Firestore security rules permit get/list for active Moderators and Administrators.
 */
export async function listOrgMembers(
  db: Firestore,
  organizationId: string,
): Promise<OrgMember[]> {
  const snapshot = await getDocs(
    collection(db, 'organizations', organizationId, 'organization_members'),
  )

  return snapshot.docs
    .map((document) => {
      const data = document.data()
      const firstName = data.first_name || ''
      const lastName = data.last_name || ''
      const name = `${firstName} ${lastName}`.trim() || data.displayName || document.id

      return {
        id: document.id,
        user_id: data.user_id || document.id,
        first_name: firstName,
        last_name: lastName,
        displayName: name,
        role: data.role || 'User',
        active: data.active !== false,
        banned: Boolean(data.banned),
        suspended_until: data.suspended_until ?? null,
        suspended_at: data.suspended_at ?? null,
        suspension_reason: data.suspension_reason ?? '',
        suspended_by: data.suspended_by ?? '',
        profile_picture: data.profile_picture || '',
      }
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

const updateUserRoleCallable = httpsCallable<
  { organizationUid: string; memberUid: string; updatedRole: string },
  { success: boolean }
>(functions, 'updateUserRole')

/**
 * Updates a member's role within an organization.
 */
export async function updateMemberRole(
  organizationUid: string,
  memberUid: string,
  updatedRole: OrgRole,
): Promise<{ success: boolean }> {
  const result = await updateUserRoleCallable({
    organizationUid,
    memberUid,
    updatedRole,
  })
  return result.data
}

export function isMemberSuspended(
  member: OrgMember,
  now = Date.now(),
): boolean {
  return (member.suspended_until?.toMillis() ?? 0) > now
}

const temporarilyBanUserCallable = httpsCallable<
  {
    organizationId: string
    memberId: string
    durationHours: number
    reason: string
  },
  {
    success: boolean
    suspensionId: string
    suspendedUntil: number
  }
>(functions, 'temporarilyBanUser')

export async function temporarilyBanMember(
  organizationId: string,
  memberId: string,
  durationHours: number,
  reason: string,
) {
  const result = await temporarilyBanUserCallable({
    organizationId,
    memberId,
    durationHours,
    reason,
  })

  return result.data
}
