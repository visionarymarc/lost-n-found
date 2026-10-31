import {
  collection,
  collectionGroup,
  getDocs,
  query,
  where,
} from 'firebase/firestore'

import {
  httpsCallable,
} from 'firebase/functions'

import { db , functions } from '../firebase/config'

export interface JoinableOrganization {
  id: string
  name: string
}

export function createOrganizationService(userId: string) {

  const joinOrganizationCallable = httpsCallable<
    { organizationUid: string },
    void
  >(functions, 'joinAnOrganization')

  async function listJoinableOrganizations(): Promise<
    JoinableOrganization[]
  > {
    try {
      const [organizationsSnapshot, membershipsSnapshot] =
        await Promise.all([
          getDocs(
            query(
              collection(db, 'organizations'),
              where('allow_external_email', '==', true),
            ),
          ),
          getDocs(
            query(
              collectionGroup(db, 'organization_members'),
              where('user_id', '==', userId),
            ),
          ),
        ])

      // Identify organizations the user already belongs to.
      const memberOrganizationIds = new Set(
        membershipsSnapshot.docs
          .map((membership) => membership.ref.parent.parent?.id)
          .filter((id): id is string => Boolean(id)),
      )

      // Exclude organizations the user already belongs to.
      return organizationsSnapshot.docs
        .filter(
          (organization) => !memberOrganizationIds.has(organization.id),
        )
        .map((organization) => ({
          id: organization.id,
          name: organization.data().organization_name as string,
        }))
        .sort((a, b) => a.name.localeCompare(b.name))

    } catch (error) {
      console.error('Error listing joinable organizations:', error)
      throw error
    }
  }

  async function joinAnOrganization(organizationUid: string): Promise<void> {
    await joinOrganizationCallable({ organizationUid })
  }

  return {
    listJoinableOrganizations,
    joinAnOrganization,
  }
}
