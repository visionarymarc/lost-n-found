import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import Icon from '../../components/Icon'
import AddLocationModal from '../../components/AddLocationModal'
import { useAuth } from '../../context/auth'
import {
  getOrganizationMembers,
  updateMemberRole,
  removeOrganizationMember,
  type OrganizationMember,
} from '../../services/organizationService.ts'
import {
  listLocations,
  removeLocation,
  type OrgLocation,
} from '../../services/locations'
import { OrgLayout, Stats } from './OrgUI'
import PhoneFormField from '../../components/PhoneFormField.tsx'

interface OrganizationManagementProps {
  organizationId?: string
}

export default function OrganizationManagement(props: OrganizationManagementProps) {
  const { organizationId: routeOrgId } = useParams()
  const organizationId = props.organizationId || routeOrgId || ''
  const { user } = useAuth()
  const [organizationName, setOrganizationName] = useState('')
  const [membershipAccess, setMembershipAccess] = useState('')
  const [organizationEmail, setOrganizationEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [roomNumber, setRoomNumber] = useState('')
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [membersLoading, setMembersLoading] = useState(true)
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)

  // Locations state
  const [locations, setLocations] = useState<OrgLocation[]>([])
  const [locationsLoading, setLocationsLoading] = useState(true)
  const [showAddLocationModal, setShowAddLocationModal] = useState(false)
  const [removingLocationId, setRemovingLocationId] = useState<string | null>(null)

  async function handleSaveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      const organizationRef = doc(db, 'organizations', organizationId)
      await updateDoc(organizationRef, {
        organization_name: organizationName,
        organization_email: organizationEmail,
        org_phone_number: phoneNumber,
        org_room_number: roomNumber,
        allow_external_email: membershipAccess === 'Public',
      })
      alert('Organization settings saved!')
    } catch (error) {
      console.error('Error saving organization settings:', error)
      alert('Unable to save organization settings.')
    }
  }

  async function handleRoleChange(memberId: string, newRole: string) {
    try {
      setUpdatingMemberId(memberId)

      await updateMemberRole(organizationId, memberId, newRole)
      setMembers((currentMembers) =>
        currentMembers.map((member) =>
          member.user_id === memberId ? { ...member, role: newRole } : member,
        ),
      )
    } catch (error) {
      console.error('Error updating member role:', error)
      alert('Unable to update member role.')
    } finally {
      setUpdatingMemberId(null)
    }
  }

  async function handleRemoveMember(memberId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to remove this member from the organization?',
    )

    if (!confirmed) return

    try {
      await removeOrganizationMember(organizationId, memberId)

      setMembers((currentMembers) =>
        currentMembers.filter((member) => member.user_id !== memberId),
      )
    } catch (error) {
      console.error('Error removing member:', error)
      alert('Unable to remove member.')
    }
  }

  async function handleRemoveLocation(location: OrgLocation) {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${location.name}"?`,
    )
    if (!confirmed) return

    try {
      setRemovingLocationId(location.id)
      await removeLocation(organizationId, location.id)
      setLocations((currentLocations) =>
        currentLocations.filter((loc) => loc.id !== location.id),
      )
    } catch (error) {
      console.error('Error removing location:', error)
      alert('Unable to remove location.')
    } finally {
      setRemovingLocationId(null)
    }
  }

  useEffect(() => {
    async function fetchOrganization() {
      try {
        const organizationRef = doc(db, 'organizations', organizationId)
        const organizationSnapshot = await getDoc(organizationRef)

        if (organizationSnapshot.exists()) {
          const data = organizationSnapshot.data()
          setOrganizationName(data.organization_name ?? '')
          setOrganizationEmail(data.organization_email ?? '')
          setPhoneNumber(data.org_phone_number ?? '')
          setRoomNumber(data.org_room_number ?? '')
          setMembershipAccess(
            data.allow_external_email ? 'Public' : 'Restricted',
          )
        }
      } catch (error) {
        console.error('Error loading organization:', error)
      }
    }
    fetchOrganization()
  }, [organizationId])

  useEffect(() => {
    async function fetchMembers() {
      try {
        setMembersLoading(true)
        const membersList = await getOrganizationMembers(organizationId)
        setMembers(membersList)
      } catch (error) {
        console.error('Error fetching members:', error)
      } finally {
        setMembersLoading(false)
      }
    }
    fetchMembers()
  }, [organizationId])

  useEffect(() => {
    async function fetchLocations() {
      try {
        setLocationsLoading(true)
        const locList = await listLocations(db, organizationId)
        setLocations(locList)
      } catch (error) {
        console.error('Error fetching locations:', error)
      } finally {
        setLocationsLoading(false)
      }
    }
    fetchLocations()
  }, [organizationId])

  const currentMember = members.find((member) => member.user_id === user?.uid)
  const isAdmin = currentMember?.role === 'Administrator'

  return (
    <OrgLayout
      title="Organization Management"
      description="Manage your organization, locations, and members."
      role={currentMember?.role}
    >
      <Stats
        items={[
          {
            label: 'Active members',
            value: members.filter((member) => member.active).length,
          },
          {
            label: 'Active locations',
            value: locations.length,
          },
        ]}
      />

      <div className="preview-split space-y-6">
        {/* Locations section */}
        <Card className="app-panel">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div className="app-section-title mb-0">
              <h2>Building & Room Locations</h2>
            </div>
            <button
              type="button"
              className="button-primary"
              onClick={() => setShowAddLocationModal(true)}
            >
              <Icon name="plus" className="size-4 mr-1.5" />
              Add Location
            </button>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Manage campus buildings, floors, and rooms that members can select
            when posting lost or found items.
          </p>

          {locationsLoading ? (
            <p className="text-sm text-muted-foreground">Loading locations...</p>
          ) : locations.length === 0 ? (
            <div className="rounded-(--radius) border border-dashed border-border p-6 text-center">
              <p className="text-sm text-muted-foreground">
                No organization locations added yet.
              </p>
              <button
                type="button"
                className="button-secondary mt-3"
                onClick={() => setShowAddLocationModal(true)}
              >
                <Icon name="plus" className="size-4 mr-1.5" />
                Add First Location
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {locations.map((loc) => (
                <div
                  key={loc.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-(--radius) border border-border bg-card"
                >
                  <div className="min-w-0 flex items-start gap-2.5">
                    <div className="mt-0.5 rounded-md bg-primary/10 p-1.5 text-primary">
                      <Icon name="pin" className="size-4 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">
                        {loc.name}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        Active location
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-xs text-red-600 hover:underline disabled:opacity-50 shrink-0 font-medium"
                    disabled={removingLocationId === loc.id}
                    onClick={() => void handleRemoveLocation(loc)}
                  >
                    {removingLocationId === loc.id ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Members section */}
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
              <caption className="sr-only">Organization members</caption>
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
                      </td>
                      <td>{member.role}</td>
                      <td>{member.active ? 'Active' : 'Inactive'}</td>
                      <td>
                        {updatingMemberId !== member.user_id && (
                          <select
                            value={member.role}
                            className="filter-select"
                            onChange={(event) =>
                              handleRoleChange(member.user_id, event.target.value)
                            }
                            disabled={
                              updatingMemberId === member.user_id ||
                              member.user_id === user?.uid ||
                              member.role === 'Administrator'
                            }
                            aria-label={`Change role for ${member.first_name} ${member.last_name}`}
                          >
                            <option value="Administrator">Administrator</option>
                            <option value="Moderator">Moderator</option>
                            <option value="Manager">Manager</option>
                            <option value="User">User</option>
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
                          onClick={() => handleRemoveMember(member.user_id)}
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

        {/* Settings section */}
        {!membersLoading && isAdmin && (
          <Card className="app-panel">
            <h2>Organization settings</h2>

            <form className="app-form" onSubmit={handleSaveSettings}>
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
              <label className="">
                <span>Membership access</span>
              </label>

              <select
                value={membershipAccess}
                className="filter-select h-11"
                onChange={(event) => setMembershipAccess(event.target.value)}
              >
                <option value="">Select membership access</option>
                <option value="Restricted">Restricted</option>
                <option value="Public">Public</option>
              </select>

              <div className="app-actions">
                <button type="submit" className="button-primary">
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
          onSuccess={async () => {
            try {
              const locList = await listLocations(db, organizationId)
              setLocations(locList)
            } catch (error) {
              console.error('Failed to reload locations:', error)
            }
          }}
        />
      )}
    </OrgLayout>
  )
}
