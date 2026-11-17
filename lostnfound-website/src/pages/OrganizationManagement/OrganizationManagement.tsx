import { useEffect, useState, type FormEvent } from 'react'
import { doc, updateDoc } from 'firebase/firestore'

import Card from '../../components/Card'
import FormField from '../../components/FormField'
import PhoneFormField from '../../components/PhoneFormField'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import FeedbackState from '../../components/FeedbackState'
import AddLocationModal from '../../components/AddLocationModal'

import { useAuth } from '../../context/auth'
import { db } from '../../firebase/config'
import {
  createLostFoundService,
  type Organization,
} from '../../services/lostFound'
import {
  listLocations,
  removeLocation,
  isLocationManager,
  type OrgLocation,
} from '../../services/locations'
import {
  listOrgMembers,
  updateMemberRole,
  AVAILABLE_ROLES,
  type OrgMember,
  type OrgRole,
} from '../../services/organizationManagement'
import { removeOrganizationMember } from '../../services/organizationService'
import { OrgLayout, Stats } from './OrgUI'

interface OrganizationManagementProps {
  organizationId: string
}

type ManagedOrgMember = OrgMember & {
  first_name?: string
  last_name?: string
}

type Notice = {
  type: 'success' | 'error'
  text: string
}

type OrganizationSettings = {
  organization_name?: string
  organization_email?: string
  org_phone_number?: string
  org_room_number?: string
  allow_external_email?: boolean
}

export default function OrganizationManagement({
  organizationId,
}: OrganizationManagementProps) {
  const { user } = useAuth()

  const [organization, setOrganization] = useState<Organization | null>(null)
  const [currentUserRole, setCurrentUserRole] = useState('')
  const [members, setMembers] = useState<ManagedOrgMember[]>([])
  const [locations, setLocations] = useState<OrgLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [version, setVersion] = useState(0)

  const [showAddLocationModal, setShowAddLocationModal] = useState(false)
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null)
  const [removingLocationId, setRemovingLocationId] = useState<string | null>(null)
  const [savingSettings, setSavingSettings] = useState(false)

  const [organizationName, setOrganizationName] = useState('')
  const [organizationEmail, setOrganizationEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [roomNumber, setRoomNumber] = useState('')
  const [membershipAccess, setMembershipAccess] = useState('')

  useEffect(() => {
    if (!organizationId || !user) return

    let active = true

    async function loadData() {
      setLoading(true)
      setError('')

      try {
        const service = createLostFoundService(db, user.uid)
        const [myOrgs, memberRows, locationRows] = await Promise.all([
          service.getMyOrganizations(),
          listOrgMembers(db, organizationId),
          listLocations(db, organizationId),
        ])

        if (!active) return

        const currentOrg = myOrgs.find((org) => org.id === organizationId)
        const currentMember = memberRows.find(
          (member) => member.user_id === user.uid,
        )
        const role = currentOrg?.role || currentMember?.role || ''

        if (!role || !isLocationManager(role)) {
          setError(
            'You do not have administrative permissions for this organization.',
          )
          setLoading(false)
          return
        }

        let loadedOrganization: Organization | null = currentOrg ?? null
        if (!loadedOrganization) {
          loadedOrganization = await service.getOrganization(organizationId)
        }

        if (!active) return

        if (!loadedOrganization) {
          setError('Organization not found.')
          setLoading(false)
          return
        }

        const settings = loadedOrganization as Organization & OrganizationSettings
        setOrganization(loadedOrganization)
        setCurrentUserRole(role)
        setMembers(memberRows)
        setLocations(locationRows)
        setOrganizationName(settings.organization_name ?? '')
        setOrganizationEmail(settings.organization_email ?? '')
        setPhoneNumber(settings.org_phone_number ?? '')
        setRoomNumber(settings.org_room_number ?? '')
        setMembershipAccess(
          settings.allow_external_email ? 'Public' : 'Restricted',
        )
        setLoading(false)
      } catch (err) {
        if (!active) return
        console.error('Failed to load organization management data:', err)
        setError(
          'Unable to load organization details. Please check your network connection.',
        )
        setLoading(false)
      }
    }

    void loadData()
    return () => {
      active = false
    }
  }, [organizationId, user, version])

  function reloadData() {
    setError('')
    setLoading(true)
    setVersion((current) => current + 1)
  }

  async function handleRoleChange(member: ManagedOrgMember, newRole: OrgRole) {
    if (!organizationId || updatingMemberId || removingMemberId) return
    if (member.role === newRole) return
    if (member.user_id === user?.uid || member.role === 'Administrator') return

    setUpdatingMemberId(member.user_id)
    setNotice(null)
    try {
      await updateMemberRole(organizationId, member.user_id, newRole)
      setMembers((current) =>
        current.map((item) =>
          item.user_id === member.user_id ? { ...item, role: newRole } : item,
        ),
      )
      setNotice({
        type: 'success',
        text: `Updated ${member.displayName} to ${newRole}.`,
      })
    } catch (err) {
      console.error('Failed to update member role:', err)
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update member role.',
      })
    } finally {
      setUpdatingMemberId(null)
    }
  }

  async function handleRemoveMember(member: ManagedOrgMember) {
    if (!organizationId || removingMemberId || updatingMemberId) return
    if (member.user_id === user?.uid || member.role === 'Administrator') return

    if (
      !window.confirm(
        `Are you sure you want to remove ${member.displayName} from this organization?`,
      )
    ) return

    setRemovingMemberId(member.user_id)
    setNotice(null)
    try {
      await removeOrganizationMember(organizationId, member.user_id)
      setMembers((current) =>
        current.filter((item) => item.user_id !== member.user_id),
      )
      setNotice({
        type: 'success',
        text: `${member.displayName} was removed from the organization.`,
      })
    } catch (err) {
      console.error('Failed to remove organization member:', err)
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove this member.',
      })
    } finally {
      setRemovingMemberId(null)
    }
  }

  async function handleRemoveLocation(location: OrgLocation) {
    if (!organizationId || removingLocationId) return
    if (!window.confirm(`Are you sure you want to remove "${location.name}"?`)) return

    setRemovingLocationId(location.id)
    setNotice(null)
    try {
      await removeLocation(organizationId, location.id)
      setLocations((current) =>
        current.filter((item) => item.id !== location.id),
      )
      setNotice({
        type: 'success',
        text: `Location "${location.name}" has been removed.`,
      })
    } catch (err) {
      console.error('Failed to remove organization location:', err)
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove location.',
      })
    } finally {
      setRemovingLocationId(null)
    }
  }

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!organizationId || savingSettings) return

    if (currentUserRole !== 'Administrator') {
      setNotice({
        type: 'error',
        text: 'Only organization administrators can change these settings.',
      })
      return
    }

    setSavingSettings(true)
    setNotice(null)
    try {
      const updates: OrganizationSettings = {
        organization_name: organizationName.trim(),
        organization_email: organizationEmail.trim(),
        org_phone_number: phoneNumber.trim(),
        org_room_number: roomNumber.trim(),
        allow_external_email: membershipAccess === 'Public',
      }
      await updateDoc(doc(db, 'organizations', organizationId), updates)
      setOrganization((current) =>
        current ? ({ ...current, ...updates } as Organization) : current,
      )
      setNotice({
        type: 'success',
        text: 'Organization settings saved successfully.',
      })
    } catch (err) {
      console.error('Failed to save organization settings:', err)
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save organization settings.',
      })
    } finally {
      setSavingSettings(false)
    }
  }

  if (loading) {
    return (
      <OrgLayout
        title="Organization Management"
        description="Manage your organization and its members."
        role={currentUserRole || undefined}
      >
        <div className="surface p-12 text-center text-muted-foreground" role="status">
          <span className="loading-spinner inline-block size-8 mb-4" />
          <p>Loading organization management workspace…</p>
        </div>
      </OrgLayout>
    )
  }

  if (error || !organization) {
    return (
      <OrgLayout
        title="Organization Management"
        description="Manage your organization and its members."
        role={currentUserRole || undefined}
      >
        <FeedbackState
          error
          title="Organization Access Restricted"
          description={error || 'We could not find this organization.'}
          icon="shield"
        >
          <button type="button" className="button-primary" onClick={reloadData}>
            Try again
          </button>
        </FeedbackState>
      </OrgLayout>
    )
  }

  const activeMemberCount = members.filter(
    (member) => member.active && !member.banned,
  ).length

  return (
    <OrgLayout
      title="Organization Management"
      description="Manage your organization, members, permissions, and campus locations."
      role={currentUserRole}
    >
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

      <Stats
        items={[
          {
            label: 'Active members',
            value: activeMemberCount,
          },
          {
            label: 'Locations',
            value: locations.length,
          },
        ]}
      />

      <section className="mb-6" aria-labelledby="locations-heading">
        <Card className="app-panel">
          <div className="app-section-title flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="locations-heading">Building &amp; Room Locations</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Locations available to members when posting lost or found items.
              </p>
            </div>
            <button
              type="button"
              className="button-primary"
              onClick={() => setShowAddLocationModal(true)}
            >
              <Icon name="plus" className="size-4" />
              Add Location
            </button>
          </div>

          {locations.length === 0 ? (
            <div className="rounded-(--radius) border border-dashed border-border p-8 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent/20 text-accent-foreground">
                <Icon name="pin" className="size-6" />
              </div>
              <h3 className="text-base font-semibold">No organization locations yet</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                Add buildings, floors, and room numbers to help members identify
                where items were found.
              </p>
              <button
                type="button"
                className="button-secondary mt-5"
                onClick={() => setShowAddLocationModal(true)}
              >
                <Icon name="plus" className="size-4" />
                Add First Location
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {locations.map((location) => (
                <div
                  key={location.id}
                  className="surface flex items-center justify-between gap-3 rounded-(--radius) border border-border p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
                      <Icon name="pin" className="size-4 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {location.name}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        Active location
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-button text-muted-foreground transition-colors hover:text-red-600"
                    title="Remove location"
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
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      <div className="preview-split space-y-6">
        <Card className="app-panel">
          <div className="app-section-title">
            <h2>Members</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review membership, update roles, and remove eligible members.
            </p>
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
                {members.length === 0 ? (
                  <tr>
                    <td colSpan={5}>No members found.</td>
                  </tr>
                ) : (
                  members.map((member) => {
                    const isCurrentUser = member.user_id === user?.uid
                    const isProtectedAdmin = member.role === 'Administrator'
                    const isUpdating = updatingMemberId === member.user_id
                    const isRemoving = removingMemberId === member.user_id
                    const memberName =
                      member.displayName ||
                      `${member.first_name ?? ''} ${member.last_name ?? ''}`.trim() ||
                      'Member'

                    return (
                      <tr key={member.id || member.user_id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <Avatar
                              name={memberName}
                              photo={member.profile_picture}
                              className="size-9 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-medium">
                                {memberName}
                                {isCurrentUser && (
                                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                                    (You)
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-xs text-muted-foreground">
                                ID: {member.user_id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{member.role}</td>
                        <td>
                          {member.banned ? (
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/30 dark:text-red-400">
                              Banned
                            </span>
                          ) : member.active ? (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                              Active
                            </span>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-800 dark:text-gray-300">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <select
                              value={member.role}
                              className="filter-select"
                              aria-label={`Change role for ${memberName}`}
                              disabled={
                                isUpdating ||
                                isRemoving ||
                                isCurrentUser ||
                                isProtectedAdmin
                              }
                              onChange={(event) =>
                                void handleRoleChange(
                                  member,
                                  event.target.value as OrgRole,
                                )
                              }
                            >
                              {AVAILABLE_ROLES.map((role) => (
                                <option key={role} value={role}>
                                  {role}
                                </option>
                              ))}
                            </select>
                            {isUpdating && (
                              <span
                                className="inline-block size-5 animate-spin rounded-full border-2 border-primary border-t-transparent"
                                role="status"
                                aria-label="Updating role"
                              />
                            )}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="button-secondary"
                            onClick={() => void handleRemoveMember(member)}
                            disabled={
                              isCurrentUser ||
                              isProtectedAdmin ||
                              isRemoving ||
                              isUpdating
                            }
                          >
                            {isRemoving ? 'Removing…' : 'Remove'}
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {currentUserRole === 'Administrator' && (
          <Card className="app-panel">
            <div className="app-section-title">
              <h2>Organization settings</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Update the organization&apos;s contact details and membership access.
              </p>
            </div>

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

              <label className="flex flex-col gap-2">
                <span>Membership access</span>
                <select
                  value={membershipAccess}
                  className="filter-select h-11"
                  onChange={(event) => setMembershipAccess(event.target.value)}
                >
                  <option value="">Select membership access</option>
                  <option value="Restricted">Restricted</option>
                  <option value="Public">Public</option>
                </select>
              </label>

              <div className="app-actions">
                <button
                  type="submit"
                  className="button-primary"
                  disabled={savingSettings}
                >
                  {savingSettings ? 'Saving…' : 'Save settings'}
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  disabled={savingSettings}
                  onClick={() => {
                    const settings =
                      organization as Organization & OrganizationSettings
                    setOrganizationName(settings.organization_name ?? '')
                    setOrganizationEmail(settings.organization_email ?? '')
                    setPhoneNumber(settings.org_phone_number ?? '')
                    setRoomNumber(settings.org_room_number ?? '')
                    setMembershipAccess(
                      settings.allow_external_email ? 'Public' : 'Restricted',
                    )
                  }}
                >
                  Reset
                </button>
              </div>
            </form>
          </Card>
        )}
      </div>

      {showAddLocationModal && (
        <AddLocationModal
          organizationId={organizationId}
          organizationName={organization.organization_name}
          onClose={() => setShowAddLocationModal(false)}
          onSuccess={(newName) => {
            setShowAddLocationModal(false)
            reloadData()
            setNotice({
              type: 'success',
              text: `Added new location "${newName}".`,
            })
          }}
        />
      )}
    </OrgLayout>
  )
}
