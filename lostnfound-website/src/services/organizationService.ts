import {
  collectionGroup,
  getDocs,
  getDoc,
  query,
  where,
  collection,
  doc,
  updateDoc,
  deleteDoc
} from "firebase/firestore";
import { db, functions } from "../firebase/config";
import { httpsCallable } from "firebase/functions";


export interface UserOrganization {
  id: string;
  organizationName: string;
  role: string;
  active: boolean;
}

export interface OrganizationMember {
  user_id: string;
  first_name: string;
  last_name: string;
  role: string;
  active: boolean;
}

interface UpdateUserRoleRequest {
  organizationUid: string
  memberUid: string
  updatedRole: string
}

interface UpdateUserRoleResponse {
  success: boolean
}

const updateUserRole = httpsCallable<
  UpdateUserRoleRequest,
  UpdateUserRoleResponse
>(functions, 'updateUserRole')

export async function updateMemberRole(organizationId: string, memberId: string, newRole: string) {
  await updateUserRole({
    organizationUid: organizationId,
    memberUid: memberId,
    updatedRole: newRole
  });
}

export async function getOrganizationMembers(organizationId: string): Promise<OrganizationMember[]> {
  const membersRef = collection(
    db,
    'organizations',
    organizationId,
    'organization_members'
  );

  const snapshot = await getDocs(membersRef);

  return snapshot.docs.map(memberDoc => ({
    ...memberDoc.data()
  })) as OrganizationMember[];
}

export async function removeOrganizationMember(
  organizationId: string,
  memberId: string
) {
  const memberRef = doc(
    db,
    'organizations',
    organizationId,
    'organization_members',
    memberId
  );

  await deleteDoc(memberRef);
}

export async function getUserOrganizations(userId: string): Promise<UserOrganization[]> {
  const membershipsQuery = query(
    collectionGroup(db, "organization_members"),
    where("user_id", "==", userId)
  );

  const membershipsSnapshot = await getDocs(membershipsQuery);
  const organizationResults = await Promise.all(
    membershipsSnapshot.docs.map(async (membershipDoc) => {
      const memberData = membershipDoc.data();
      const organizationRef = membershipDoc.ref.parent.parent;
      if (!organizationRef) return null;
      const organizationSnapshot = await getDoc(organizationRef);
      if (!organizationSnapshot.exists()) return null;
      const organizationData = organizationSnapshot.data();
      return {
        id: organizationSnapshot.id,
        organizationName:
          organizationData.organization_name ?? "Unnamed organization",
        role: memberData.role,
        active: memberData.active === true,
      };
    })
  );
  return organizationResults.filter(
    (organization): organization is UserOrganization =>
      organization !== null
  );
}