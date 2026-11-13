import {
  collection,
  getDocs,
  type Firestore,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase/config'

export interface OrgLocation {
  id: string
  name: string
  active: boolean
}

export const MANAGER_ROLES = ['Moderator', 'Administrator']

/**
 * True for roles allowed to manage organization locations and users.
 */
export function isLocationManager(role?: string | null): boolean {
  if (!role) return false
  const normalized = role.toLowerCase()
  return (
    normalized === 'moderator' ||
    normalized === 'administrator' ||
    normalized === 'admin'
  )
}

/**
 * Extracts the primary building name from a location string.
 * Handles patterns such as:
 * - "Whiteman" -> "Whiteman"
 * - "Whiteman, Floor 2, Room 255" -> "Whiteman"
 * - "whiteman floor 2 room 255" -> "whiteman"
 * - "Science Hall - 2nd Floor" -> "Science Hall"
 */
export function extractBuilding(locationStr?: string | null): string {
  if (!locationStr) return ''
  const trimmed = locationStr.trim()
  const firstPart = trimmed.split(/[,;\-–]/)[0].trim()
  const building = firstPart
    .split(
      /\s+(?:floor\b|room\b|level\b|fl\b|rm\b|\d+(?:st|nd|rd|th)\s+floor|first\s+floor|second\s+floor|third\s+floor)/i,
    )[0]
    .trim()
  return building
}

/** Active locations for an organization, sorted by name. */
export async function listLocations(
  db: Firestore,
  organizationId: string,
): Promise<OrgLocation[]> {
  const snapshot = await getDocs(
    collection(db, 'organizations', organizationId, 'locations'),
  )

  return snapshot.docs
    .map((document) => {
      const data = document.data()
      return {
        id: document.id,
        name: String(data.name ?? ''),
        active: data.active !== false,
      }
    })
    .filter((location) => location.active)
    .sort((a, b) => a.name.localeCompare(b.name))
}

const addLocationCallable = httpsCallable<
  { organizationId: string; locationName: string },
  { success: boolean; locationId?: string }
>(functions, 'addOrganizationLocation')

const removeLocationCallable = httpsCallable<
  { organizationId: string; locationId: string },
  { success: boolean }
>(functions, 'removeOrganizationLocation')

const updateLocationCallable = httpsCallable<
  {
    organizationId: string
    locationId: string
    locationName?: string
    active?: boolean
  },
  { success: boolean }
>(functions, 'updateOrganizationLocation')

export async function addLocation(
  organizationId: string,
  locationName: string,
) {
  return await addLocationCallable({ organizationId, locationName })
}

export async function removeLocation(
  organizationId: string,
  locationId: string,
) {
  return await removeLocationCallable({ organizationId, locationId })
}

export async function updateLocation(
  organizationId: string,
  locationId: string,
  updates: { locationName?: string; active?: boolean },
) {
  return await updateLocationCallable({
    organizationId,
    locationId,
    ...updates,
  })
}
