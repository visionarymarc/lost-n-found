import {
  collection,
  getDocs,
  type Firestore,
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
