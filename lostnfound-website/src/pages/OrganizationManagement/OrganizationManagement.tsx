
import { useState, useEffect, type FormEvent } from 'react'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import PhoneFormField from '../../components/PhoneFormField.tsx'
import AddLocationModal from '../../components/AddLocationModal'
import Icon from '../../components/Icon'
import { useAuth } from '../../context/auth'

import {
  getOrganizationMembers,
  updateMemberRole,
  removeOrganizationMember,
  type OrganizationMember
} from '../../services/organizationService.ts'

import {
  listLocations,
  removeLocation,
  isLocationManager,
  type OrgLocation
} from '../../services/locations'

import { OrgLayout, Stats } from './OrgUI'

interface OrganizationManagementProps {
  organizationId: string;
}

interface Notice {
  type: 'success' | 'error'
  text: string
}

export default function OrganizationManagement({
  organizationId
}: OrganizationManagementProps) {
  const { user } = useAuth()

  const [organizationName, setOrganizationName] = useState('')
  const [membershipAccess, setMembershipAccess] = useState('')
  const [organizationEmail, setOrganizationEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [roomNumber, setRoomNumber] = useState('')

  // Organization members
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [membersLoading, setMembersLoading] = useState(true)
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)

  // Organization locations
  const [locations, setLocations] = useState<OrgLocation[]>([])
  const [locationsLoading, setLocationsLoading] = useState(true)
  const [locationsError, setLocationsError] = useState('')
  const [showAddLocationModal, setShowAddLocationModal] = useState(false)
  const [removingLocationId, setRemovingLocationId] = useState<string | null>(null)
  const [locationsVersion, setLocationsVersion] = useState(0)

  const [notice, setNotice] = useState<Notice | null>(null)

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      const organizationRef = doc(db, 'organizations', organizationId)

      await updateDoc(organizationRef, {
        organization_name: organizationName,
        organization_email: organizationEmail,
        org_phone_number: phoneNumber,
        org_room_number: roomNumber,
        allow_external_email: membershipAccess === 'Public'
      })

      setNotice({
        type: 'success',
        text: 'Organization settings saved successfully.'
      })
    } catch (error) {
      console.error('Error saving organization settings:', error)

      setNotice({
        type: 'error',
        text: 'Unable to save organization settings.'
      })
    }
  }

  async function handleRoleChange(memberId: string, newRole: string) {
    try {
      setUpdatingMemberId(memberId)

      await updateMemberRole(organizationId, memberId, newRole)

      setMembers((currentMembers) =>
        currentMembers.map((member) =>
          member.user_id === memberId
            ? { ...member, role: newRole }
            : member
        )
      )

      setNotice({
        type: 'success',
        text: 'Member role updated successfully.'
      })
    } catch (error) {
      console.error('Error updating member role:', error)

      setNotice({
        type: 'error',
        text: 'Unable to update member role.'
      })
    } finally {
      setUpdatingMemberId(null)
    }
  }

  async function handleRemoveMember(memberId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to remove this member from the organization?'
    )

    if (!confirmed) return

    try {
      await removeOrganizationMember(organizationId, memberId)

      setMembers((currentMembers) =>
        currentMembers.filter((member) => member.user_id !== memberId)
      )

      setNotice({
        type: 'success',
        text: 'Member removed successfully.'
      })
    } catch (error) {
      console.error('Error removing member:', error)

      setNotice({
        type: 'error',
        text: 'Unable to remove member.'
      })
    }
  }

  function reloadLocations() {
    setLocationsError('')
    setLocationsVersion((current) => current + 1)
  }

  async function handleRemoveLocation(location: OrgLocation) {
    if (removingLocationId) return

    const confirmed = window.confirm(
      `Are you sure you want to remove "${location.name}"?`
    )

    if (!confirmed) return

    setRemovingLocationId(location.id)
    setNotice(null)

    try {
      await removeLocation(organizationId, location.id)

      setLocations((currentLocations) =>
        currentLocations.filter((item) => item.id !== location.id)
      )

      setNotice({
        type: 'success',
        text: `Location "${location.name}" has been removed.`
      })
    } catch (error) {
      console.error('Error removing location:', error)

      setNotice({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Unable to remove location. Please try again.'
      })
    } finally {
      setRemovingLocationId(null)
    }
  }

  useEffect(() => {
    let active = true

    async function fetchOrganization() {
      try {
        const organizationRef = doc(db, 'organizations', organizationId)
        const organizationSnapshot = await getDoc(organizationRef)

        if (!active) return

        if (organizationSnapshot.exists()) {
          const data = organizationSnapshot.data()

          setOrganizationName(data.organization_name ?? '')
          setOrganizationEmail(data.organization_email ?? '')
          setPhoneNumber(data.org_phone_number ?? '')
          setRoomNumber(data.org_room_number ?? '')
          setMembershipAccess(
            data.allow_external_email ? 'Public' : 'Restricted'
          )
        }
      } catch (error) {
        if (!active) return

        console.error('Error loading organization:', error)
      }
    }

    void fetchOrganization()

    return () => {
      active = false
    }
  }, [organizationId])

  useEffect(() => {
    let active = true

    async function fetchMembers() {
      try {
        setMembersLoading(true)

        const membersList = await getOrganizationMembers(organizationId)

        if (active) {
          setMembers(membersList)
        }
      } catch (error) {
        if (!active) return

        console.error('Error fetching members:', error)
      } finally {
        if (active) {
          setMembersLoading(false)
        }
      }
    }

    void fetchMembers()

    return () => {
      active = false
    }
  }, [organizationId])

  useEffect(() => {
    let active = true

    async function fetchLocations() {
      try {
        setLocationsLoading(true)
        setLocationsError('')

        const locationsList = await listLocations(db, organizationId)

        if (active) {
          setLocations(locationsList)
        }
      } catch (error) {
        if (!active) return

        console.error('Error fetching organization locations:', error)

        setLocationsError(
          'Unable to load organization locations. Please try again.'
        )
      } finally {
        if (active) {
          setLocationsLoading(false)
        }
      }
    }

    void fetchLocations()

    return () => {
      active = false
    }
  }, [organizationId, locationsVersion])

  const currentMember = members.find(
    (member) => member.user_id === user?.uid
  )

  const isAdmin = currentMember?.role === 'Administrator'

  const canManageLocations = isLocationManager(
    currentMember?.role ?? ''
  )

  return (
    <OrgLayout
      title="Organization Management"
      description="Manage your organization and its members."
      role={currentMember?.role}
    >
      <Stats
        items={[
          {
            label: 'Active members',
            value: members.filter((member) => member.active).length
          },
          {
            label: 'Organization locations',
            value: locations.length
          }
        ]}
      />

      {/* Feedback notification */}
      {notice && (
        <div
          role="alert"
          className={`mb-6 flex items-center justify-between gap-3 rounded-(--radius) p-4 text-sm font-medium ${
            notice.type === 'success'
              ? 'border border-emerald-500/20 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border border-red-500/20 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Icon
              name={notice.type === 'success' ? 'check' : 'shield'}
              className="size-5 shrink-0"
            />
            <span>{notice.text}</span>
          </div>

          <button
            type="button"
            className="text-xs underline hover:no-underline"
            onClick={() => setNotice(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="space-y-6">

        <Card className="app-panel">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <div className="app-section-title">
                <h2>Building & Room Locations</h2>
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                Locations available for members when posting lost or found
                items.
              </p>
            </div>

            {canManageLocations && (
              <button
                type="button"
                className="button-primary shrink-0"
                onClick={() => setShowAddLocationModal(true)}
              >
                <Icon name="plus" className="size-4" />
                Add Location
              </button>
            )}
          </div>

          {locationsLoading ? (
            <div
              className="py-8 text-center text-muted-foreground"
              role="status"
            >
              <span className="loading-spinner inline-block size-6 mb-3" />
              <p>Loading organization locations...</p>
            </div>
          ) : locationsError ? (
            <div className="rounded-(--radius) border border-dashed border-border p-8 text-center">
              <p className="text-sm text-muted-foreground mb-4">
                {locationsError}
              </p>

              <button
                type="button"
                className="button-secondary"
                onClick={reloadLocations}
              >
                Try Again
              </button>
            </div>
          ) : locations.length === 0 ? (
            <div className="rounded-(--radius) border border-dashed border-border p-8 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent/20 text-accent-foreground mb-3">
                <Icon name="pin" className="size-6" />
              </div>

              <h3 className="text-base font-semibold text-foreground">
                No organization locations yet
              </h3>

              <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
                Add buildings, floors, and room numbers to help your members
                easily pinpoint where items were found.
              </p>

              {canManageLocations && (
                <button
                  type="button"
                  className="button-secondary mt-5"
                  onClick={() => setShowAddLocationModal(true)}
                >
                  <Icon name="plus" className="size-4" />
                  Add First Location
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {locations.map((location) => (
                <div
                  key={location.id}
                  className="surface flex items-center justify-between gap-3 p-4 rounded-(--radius) border border-border"
                >
                  <div className="min-w-0 flex items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
                      <Icon name="pin" className="size-4 shrink-0" />
                    </div>

                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">
                        {location.name}
                      </p>

                      <span className="text-xs text-muted-foreground">
                        Active location
                      </span>
                    </div>
                  </div>

                  {canManageLocations && (
                    <button
                      type="button"
                      className="icon-button text-muted-foreground hover:text-red-600 transition-colors"
                      title="Deactivate location"
                      aria-label={`Remove ${location.name}`}
                      disabled={removingLocationId === location.id}
                      onClick={() => void handleRemoveLocation(location)}
                    >
                      {removingLocationId === location.id ? (
                        <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      ) : (
                        <Icon name="close" className="size-4" />
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="app-panel">
          <div className="app-section-title">
            <h2>Members</h2>
          </div>

          <div
            className="app-table-wrap"
            role="region"
            aria-label="Organization members"
            tabIndex={0}
          >
            <table className="app-table">
              <caption className="sr-only">
                Organization members
              </caption>

              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                  <th scope="col">Kick</th>
                </tr>
              </thead>

              <tbody>
                {membersLoading ? (
                  <tr>
                    <td colSpan={5}>Loading members...</td>
                  </tr>
                ) : members.length === 0 ? (
                  <tr>
                    <td colSpan={5}>No members found.</td>
                  </tr>
                ) : (
                  members.map((member) => (
                    <tr key={member.user_id}>
                      <td>
                        {member.first_name} {member.last_name}
                        {member.user_id === user?.uid && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </td>

                      <td>{member.role}</td>

                      <td>
                        {member.active ? 'Active' : 'Inactive'}
                      </td>

                      <td>
                        {updatingMemberId !== member.user_id && (
                          <select
                            value={member.role}
                            className="filter-select"
                            onChange={(event) =>
                              void handleRoleChange(
                                member.user_id,
                                event.target.value
                              )
                            }
                            disabled={
                              member.user_id === user?.uid ||
                              member.role === 'Administrator'
                            }
                            aria-label={`Change role for ${member.first_name} ${member.last_name}`}
                          >
                            <option value="Administrator">
                              Administrator
                            </option>
                            <option value="Moderator">
                              Moderator
                            </option>
                            <option value="Manager">
                              Manager
                            </option>
                            <option value="User">
                              User
                            </option>
                          </select>
                        )}

                        {updatingMemberId === member.user_id && (
                          <div
                            className="relative w-7 h-7 mb-6"
                            aria-hidden="true"
                          >
                            <div className="absolute inset-0 rounded-full border-4 border-secondary" />
                            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
                          </div>
                        )}
                      </td>

                      <td>
                        <button
                          type="button"
                          onClick={() =>
                            void handleRemoveMember(member.user_id)
                          }
                          disabled={
                            member.user_id === user?.uid ||
                            member.role === 'Administrator'
                          }
                          className="button-secondary"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {!membersLoading && isAdmin && (
          <Card className="app-panel">
            <h2>Organization settings</h2>

            <form
              className="app-form"
              onSubmit={handleSaveSettings}
            >
              <FormField
                id="org-name"
                label="Organization name"
                value={organizationName}
                onChange={setOrganizationName}
              />

              <FormField
                id="org-email"
                label="Organization email"
                value={organizationEmail}
                onChange={setOrganizationEmail}
              />

              <PhoneFormField
                id="org-phone"
                label="Phone number"
                value={phoneNumber}
                onChange={setPhoneNumber}
              />

              <FormField
                id="org-room"
                label="Room number"
                value={roomNumber}
                onChange={setRoomNumber}
              />

              <label>
                <span>Membership access</span>
              </label>

              <select
                value={membershipAccess}
                className="filter-select h-11"
                onChange={(event) =>
                  setMembershipAccess(event.target.value)
                }
              >
                <option value="">
                  Select membership access
                </option>
                <option value="Restricted">
                  Restricted
                </option>
                <option value="Public">
                  Public
                </option>
              </select>

              <div className="app-actions">
                <button
                  type="submit"
                  className="button-primary"
                >
                  Save settings
                </button>

                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => {
                    setOrganizationName('')
                    setMembershipAccess('')
                  }}
                >
                  Clear
                </button>
              </div>
            </form>
          </Card>
        )}
      </div>

      {showAddLocationModal && (
        <AddLocationModal
          organizationId={organizationId}
          organizationName={organizationName}
          onClose={() => setShowAddLocationModal(false)}
          onSuccess={(newName) => {
            setShowAddLocationModal(false)

            reloadLocations()

            setNotice({
              type: 'success',
              text: `Added new location "${newName}".`
            })
          }}
        />
      )}
    </OrgLayout>
  )
}
