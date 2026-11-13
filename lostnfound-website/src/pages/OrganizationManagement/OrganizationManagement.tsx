import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'
import Card from '../../components/Card'
import Avatar from '../../components/Avatar'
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

export default function OrganizationManagement() {
  const { organizationId } = useParams<{ organizationId: string }>()
  const { user } = useAuth()

  const [organization, setOrganization] = useState<Organization | null>(null)
  const [currentUserRole, setCurrentUserRole] = useState<string>('')
  const [members, setMembers] = useState<OrgMember[]>([])
  const [locations, setLocations] = useState<OrgLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [version, setVersion] = useState(0)

  // Modals state
  const [showAddLocationModal, setShowAddLocationModal] = useState(false)
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)
  const [removingLocationId, setRemovingLocationId] = useState<string | null>(null)

  useEffect(() => {
    if (!organizationId || !user) return
    let active = true

    const lostFoundService = createLostFoundService(db, user.uid)
    Promise.all([
      lostFoundService.getMyOrganizations(),
      listOrgMembers(db, organizationId).catch((err) => {
        console.warn('Could not list members directly:', err)
        return []
      }),
      listLocations(db, organizationId).catch((err) => {
        console.warn('Could not list locations:', err)
        return []
      }),
    ])
      .then(async ([myOrgs, membersData, locationsData]) => {
        if (!active) return

        const currentOrg = myOrgs.find((o) => o.id === organizationId)

        if (!currentOrg) {
          const orgDoc = await lostFoundService.getOrganization(organizationId)
          if (!active) return
          if (!orgDoc) {
            setError('Organization not found.')
            setLoading(false)
            return
          }
          setOrganization(orgDoc)
        } else {
          setOrganization(currentOrg)
          setCurrentUserRole(currentOrg.role || '')
        }

        const role = currentOrg?.role
        if (role && !isLocationManager(role)) {
          setError('You do not have administrative permissions for this organization.')
          setLoading(false)
          return
        }

        setMembers(membersData)
        setLocations(locationsData)
        setLoading(false)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        console.error('Failed to load organization data:', err)
        setError('Unable to load organization details. Please check your network connection.')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [organizationId, user, version])

  function reloadData() {
    setError('')
    setLoading(true)
    setVersion((v) => v + 1)
  }

  async function handleRoleChange(member: OrgMember, newRole: OrgRole) {
    if (!organizationId || updatingMemberId) return
    if (member.role === newRole) return

    setUpdatingMemberId(member.user_id)
    setNotice(null)

    try {
      await updateMemberRole(organizationId, member.user_id, newRole)
      setMembers((prev) =>
        prev.map((m) =>
          m.user_id === member.user_id ? { ...m, role: newRole } : m,
        ),
      )
      setNotice({
        type: 'success',
        text: `Updated ${member.displayName} to ${newRole}.`,
      })
    } catch (err: unknown) {
      console.error('Failed to update member role:', err)
      const message =
        err instanceof Error ? err.message : 'Could not update role. Please try again.'
      setNotice({ type: 'error', text: message })
    } finally {
      setUpdatingMemberId(null)
    }
  }

  async function handleRemoveLocation(location: OrgLocation) {
    if (!organizationId || removingLocationId) return
    if (!confirm(`Are you sure you want to remove "${location.name}"?`)) return

    setRemovingLocationId(location.id)
    setNotice(null)

    try {
      await removeLocation(organizationId, location.id)
      setLocations((prev) => prev.filter((loc) => loc.id !== location.id))
      setNotice({
        type: 'success',
        text: `Location "${location.name}" has been removed.`,
      })
    } catch (err: unknown) {
      console.error('Failed to remove location:', err)
      const message =
        err instanceof Error ? err.message : 'Could not remove location. Please try again.'
      setNotice({ type: 'error', text: message })
    } finally {
      setRemovingLocationId(null)
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="surface p-12 text-center text-muted-foreground" role="status">
          <span className="loading-spinner inline-block size-8 mb-4" />
          <p>Loading organization management workspace…</p>
        </div>
      </AppShell>
    )
  }

  if (error || !organization) {
    return (
      <AppShell>
        <FeedbackState
          error
          title="Organization Access Restricted"
          description={error || 'We could not find this organization.'}
          icon="shield"
        >
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="button-primary"
              onClick={reloadData}
            >
              Try again
            </button>
            <Link to="/info" className="button-secondary">
              Back to communities
            </Link>
          </div>
        </FeedbackState>
      </AppShell>
    )
  }

  return (
    <AppShell>
      {/* Header section */}
      <div className="page-heading">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="eyebrow">ORGANIZATION MANAGEMENT</span>
            {currentUserRole && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {currentUserRole}
              </span>
            )}
          </div>
          <h1>{organization.organization_name}</h1>
          <p>
            Manage member permissions and configure campus buildings, floors, and
            rooms.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/info" className="button-secondary">
            <Icon name="arrow" className="size-4 rotate-180" />
            View Community
          </Link>
          <button
            type="button"
            className="button-primary"
            onClick={() => setShowAddLocationModal(true)}
          >
            <Icon name="plus" className="size-4" />
            Add Location
          </button>
        </div>
      </div>

      {/* Notice feedback banner */}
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

      {/* Main Content Layout */}
      <div className="space-y-10">
        {/* SECTION 1: Locations Management */}
        <section aria-labelledby="locations-heading">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
              <div>
                <h2 id="locations-heading" className="text-2xl text-primary">
                  Building & Room Locations
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Locations available for members when posting lost or found
                  items.
                </p>
              </div>
              <button
                type="button"
                className="button-primary shrink-0"
                onClick={() => setShowAddLocationModal(true)}
              >
                <Icon name="plus" className="size-4" />
                Add Location
              </button>
            </div>

            {locations.length === 0 ? (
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
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        {/* SECTION 2: Members & Roles Management */}
        <section aria-labelledby="members-heading">
          <Card className="p-6 sm:p-8">
            <div className="mb-6">
              <h2 id="members-heading" className="text-2xl text-primary">
                Organization Members & Roles
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                View all members of this organization and manage their
                administrative permissions.
              </p>
            </div>

            {members.length === 0 ? (
              <div className="rounded-(--radius) border border-dashed border-border p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No member records found for this community.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                      <th scope="col" className="pb-3 pr-4 font-semibold">
                        Member
                      </th>
                      <th scope="col" className="pb-3 px-4 font-semibold">
                        Status
                      </th>
                      <th scope="col" className="pb-3 px-4 font-semibold">
                        Role
                      </th>
                      <th scope="col" className="pb-3 pl-4 font-semibold text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {members.map((member) => {
                      const isCurrentUser = member.user_id === user?.uid
                      const isUpdating = updatingMemberId === member.user_id

                      return (
                        <tr key={member.id} className="hover:bg-muted/40 transition-colors">
                          <td className="py-4 pr-4">
                            <div className="flex items-center gap-3">
                              <Avatar
                                name={member.displayName || 'Member'}
                                photo={member.profile_picture}
                                className="size-9 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-medium text-foreground truncate">
                                  {member.displayName}
                                  {isCurrentUser && (
                                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                                      (You)
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-muted-foreground truncate">
                                  ID: {member.user_id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            {member.banned ? (
                              <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/30 dark:text-red-400">
                                Banned
                              </span>
                            ) : member.active ? (
                              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-800 dark:text-gray-300">
                                Inactive
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <span className="font-medium text-foreground">
                              {member.role}
                            </span>
                          </td>
                          <td className="py-4 pl-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {isUpdating ? (
                                <span className="inline-block size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                              ) : (
                                <select
                                  aria-label={`Change role for ${member.displayName}`}
                                  className="h-9 px-3 rounded-(--radius) border border-border bg-card text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                                  value={member.role}
                                  disabled={isUpdating}
                                  onChange={(e) =>
                                    void handleRoleChange(
                                      member,
                                      e.target.value as OrgRole,
                                    )
                                  }
                                >
                                  {AVAILABLE_ROLES.map((role) => (
                                    <option key={role} value={role}>
                                      {role}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </section>
      </div>

      {/* Add Location Modal */}
      {showAddLocationModal && organizationId && (
        <AddLocationModal
          organizationId={organizationId}
          organizationName={organization.organization_name}
          onClose={() => setShowAddLocationModal(false)}
          onSuccess={(newName) => {
            reloadData()
            setNotice({
              type: 'success',
              text: `Added new location "${newName}".`,
            })
          }}
        />
      )}
    </AppShell>
  )
}
