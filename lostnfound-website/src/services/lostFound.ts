import {
  addDoc,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  Timestamp,
  type DocumentData,
  type Firestore,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'

export type ItemType = 'lost' | 'found'
export type ItemStatus = 'open' | 'resolved' | 'archived'
export type ItemCategory = 'electronics' | 'clothing' | 'keys' | 'bags' | 'identification' | 'other'
export type ClaimStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

export interface ItemInput {
  type: ItemType
  title: string
  description: string
  category: ItemCategory
  location: string
  dropOffLocation?: string
  occurredAt: Date
}

export interface Item extends Omit<ItemInput, 'occurredAt'> {
  id: string
  occurredAt: Timestamp
  createdBy: string
  createdAt: Timestamp
  updatedAt: Timestamp
  status: ItemStatus
  acceptedClaimId: string | null
}

export interface Claim {
  id: string
  message: string
  status: ClaimStatus
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Organization {
  id: string
  logoURL?: string
  organization_name: string
  organization_email: string
  org_phone_number: string
  org_room_number: string
  email_domain?: string
  allow_external_email?: boolean
  marketplace_enabled?: boolean
  role: string
}

export interface ListingOptions {
  type?: ItemType
  status?: ItemStatus
  pageSize?: number
  cursor?: QueryDocumentSnapshot<DocumentData>
}

function id(value: string): string {
  if (!value || value.includes('/') || value === '.' || value === '..') {
    throw new Error('A valid document ID is required.')
  }
  return value
}

function cleanText(value: string, max: number, field: string): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new Error(`${field} must contain 1–${max} characters.`)
  }
  return value.trim()
}

function itemDetails(input: Omit<ItemInput, 'type'>) {
  if (!['electronics', 'clothing', 'keys', 'bags', 'identification', 'other'].includes(input.category)) {
    throw new Error('Invalid category.')
  }

  if (
    !(input.occurredAt instanceof Date) ||
    !Number.isFinite(input.occurredAt.getTime()) ||
    input.occurredAt.getTime() > Date.now()
  ) {
    throw new Error('The lost/found date must be a valid date in the past.')
  }

  return {
    title: cleanText(input.title, 120, 'Title'),
    description: cleanText(input.description, 2000, 'Description'),
    category: input.category,
    location: cleanText(input.location, 200, 'Location'),
    occurredAt: Timestamp.fromDate(input.occurredAt),
  }
}

/** Firebase Auth supplies the actual identity; Firestore rules enforce every operation. */
export function createLostFoundService(db: Firestore, userId: string) {
  id(userId)

  const userRef = (userId: string) => doc(db, 'users', id(userId))

  const orgRef = (orgId: string) => doc(db, 'organizations', id(orgId))
  const itemsRef = (orgId: string) => collection(orgRef(orgId), 'items')
  const itemRef = (orgId: string, itemId: string) => doc(itemsRef(orgId), id(itemId))

  const claimRef = (orgId: string, itemId: string, claimantId: string) =>
    doc(itemRef(orgId, itemId), 'claims', id(claimantId))

  async function cannotJoinOrg(): Promise<boolean> {
    const userDoc = await getDoc(userRef(userId))
    if (userDoc.exists()) {
      const orgJoinPermission = userDoc.get('restricted')

      return orgJoinPermission
    }
    return false
  }

  async function getMyOrganizations(): Promise<Organization[]> {
  try {
    const memberships = await getDocs(
      query(
        collectionGroup(db, 'organization_members'),
        where('user_id', '==', userId),
        where('active', '==', true),
      ),
    )

    const organizations = await Promise.all(
      memberships.docs
        .filter(
          member =>
            member.id === userId &&
            member.ref.parent.parent?.parent.path === 'organizations',
        )
        .map(async member => {
          const orgRef = member.ref.parent.parent!
          const snapshot = await getDoc(orgRef)
          const data = snapshot.data()
          const name = data?.organization_name
          const role = member.data().role

          return snapshot.exists() &&
            typeof name === 'string' &&
            name.trim() &&
            true
            ? {
                ...data,
                id: snapshot.id,
                role: role || 'Member',
                ...(data?.marketplace_enabled !== undefined ? { marketplace_enabled: data.marketplace_enabled } : {}),
              } as Organization
            : null
        }),
    )

    return organizations
      .filter((org): org is Organization => org !== null)
      .sort((a, b) =>
        a.organization_name.localeCompare(b.organization_name),
      )
  } catch (error) {
    console.error('Failed to retrieve organizations:', error)

    if (error instanceof Error) {
      console.error('Error message:', error.message)
      console.error('Error code:', (error as { code?: string }).code)
    }

    throw error
  }
}

  return {
    cannotJoinOrg,
    getMyOrganizations,
    async getOrganization(orgId: string): Promise<Organization | null> {
      const snapshot = await getDoc(orgRef(orgId))

      return snapshot.exists()
        ? { ...snapshot.data(), id: snapshot.id, ...(snapshot.data().marketplace_enabled !== undefined ? { marketplace_enabled: snapshot.data().marketplace_enabled } : {}) } as Organization
        : null
    },

    async getMyOrganization(): Promise<Organization | null> {
      const membershipQuery = query(
        collectionGroup(db, 'organization_members'),
        where('user_id', '==', userId)
      )

      const membershipSnapshot = await getDocs(membershipQuery)

      const membership = membershipSnapshot.docs.find(
        document => document.data().active !== false
      )

      if (!membership) {
        return null
      }

      const organizationRef = membership.ref.parent.parent

      if (!organizationRef) {
        return null
      }

      const organizationSnapshot = await getDoc(organizationRef)

      return organizationSnapshot.exists()
        ? {
          ...organizationSnapshot.data(),
          id: organizationSnapshot.id,
        } as Organization
        : null
    },

    async createItem(orgId: string, input: ItemInput): Promise<string> {
      if (!['lost', 'found'].includes(input.type)) {
        throw new Error('Invalid report type.')
      }

      const ref = await addDoc(itemsRef(orgId), {
        ...itemDetails(input),
        type: input.type,
        createdBy: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        status: 'open',
        acceptedClaimId: null,
      })

      return ref.id
    },

    async getItem(orgId: string, itemId: string): Promise<Item | null> {
      const snapshot = await getDoc(itemRef(orgId, itemId))

      return snapshot.exists()
        ? { ...snapshot.data(), id: snapshot.id } as Item
        : null
    },

    async listItems(orgId: string, options: ListingOptions = {}) {
      const pageSize = options.pageSize ?? 20

      if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
        throw new Error('Page size must be between 1 and 100.')
      }

      if (options.type !== undefined && !['lost', 'found'].includes(options.type)) {
        throw new Error('Invalid report type.')
      }

      if (
        options.status !== undefined &&
        !['open', 'resolved', 'archived'].includes(options.status)
      ) {
        throw new Error('Invalid report status.')
      }

      const constraints: QueryConstraint[] = []

      if (options.type) {
        constraints.push(where('type', '==', options.type))
      }

      if (options.status) {
        constraints.push(where('status', '==', options.status))
      }

      constraints.push(orderBy('createdAt', 'desc'))

      if (options.cursor) {
        if (options.cursor.ref.parent.path !== itemsRef(orgId).path) {
          throw new Error('The cursor must belong to this organization.')
        }

        constraints.push(startAfter(options.cursor))
      }

      constraints.push(limit(pageSize))

      const snapshot = await getDocs(
        query(itemsRef(orgId), ...constraints)
      )

      return {
        items: snapshot.docs.map(
          document => ({ ...document.data(), id: document.id }) as Item
        ),
        cursor:
          snapshot.docs.length === pageSize
            ? snapshot.docs.at(-1)
            : undefined,
      }
    },

    async updateItem(
      orgId: string,
      itemId: string,
      input: Omit<ItemInput, 'type'>
    ) {
      await updateDoc(itemRef(orgId, itemId), {
        ...itemDetails(input),
        updatedAt: serverTimestamp(),
      })
    },

    async archiveItem(orgId: string, itemId: string) {
      await updateDoc(itemRef(orgId, itemId), {
        status: 'archived',
        updatedAt: serverTimestamp(),
      })
    },

    async submitClaim(orgId: string, itemId: string, message: string) {
      await setDoc(claimRef(orgId, itemId, userId), {
        message: cleanText(message, 2000, 'Claim message'),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })

      return userId
    },

    async getMyClaim(orgId: string, itemId: string): Promise<Claim | null> {
      const snapshot = await getDoc(
        claimRef(orgId, itemId, userId)
      )

      return snapshot.exists()
        ? { ...snapshot.data(), id: snapshot.id } as Claim
        : null
    },

    /** Only the report author may list all claims. Others should call getMyClaim. */
    async listClaims(orgId: string, itemId: string): Promise<Claim[]> {
      const snapshot = await getDocs(
        collection(itemRef(orgId, itemId), 'claims')
      )

      return snapshot.docs.map(
        document => ({ ...document.data(), id: document.id }) as Claim
      )
    },

    async withdrawClaim(orgId: string, itemId: string) {
      await updateDoc(claimRef(orgId, itemId, userId), {
        status: 'withdrawn',
        updatedAt: serverTimestamp(),
      })
    },

    async rejectClaim(orgId: string, itemId: string, claimantId: string) {
      await updateDoc(claimRef(orgId, itemId, claimantId), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      })
    },

    /** Accept after coordinating the return. Concurrent approvals cannot resolve twice. */
    async acceptClaim(orgId: string, itemId: string, claimantId: string) {
      const report = itemRef(orgId, itemId)
      const claim = claimRef(orgId, itemId, claimantId)

      await runTransaction(db, async transaction => {
        const reportSnapshot = await transaction.get(report)
        const claimSnapshot = await transaction.get(claim)

        if (!reportSnapshot.exists() || !claimSnapshot.exists()) {
          throw new Error('The report or claim does not exist.')
        }

        if (reportSnapshot.data().createdBy !== userId) {
          throw new Error('Only the report author may accept claims.')
        }

        if (
          reportSnapshot.data().status !== 'open' ||
          claimSnapshot.data().status !== 'pending'
        ) {
          throw new Error('Only pending claims on open reports can be accepted.')
        }

        transaction.update(report, {
          status: 'resolved',
          acceptedClaimId: claimantId,
          updatedAt: serverTimestamp(),
        })

        transaction.update(claim, {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        })
      })
    },
  }
}
