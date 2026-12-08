import { useState, useEffect, type FormEvent } from 'react'
import { collection, query, where, getDocs, type Timestamp } from 'firebase/firestore'
import { useParams } from 'react-router-dom'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db, functions } from '../../firebase/config'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import PhoneFormField from '../../components/PhoneFormField.tsx'
import AddLocationModal from '../../components/AddLocationModal'
import Icon from '../../components/Icon'
import { useAuth } from '../../context/auth'
import { useOrganization } from '../../context/organization'
import { updateOrganizationMarketplaceAccess } from '../../services/organizationMarketplace'

import {
  getOrganizationMembers,
  updateMemberRole,
  removeOrganizationMember,
  isOrganizationMemberSuspended,
  type OrganizationMember,
} from '../../services/organizationService.ts'

import {
  listLocations,
  removeLocation,
  isLocationManager,
  type OrgLocation,
} from '../../services/locations'

import { OrgLayout, Stats } from './OrgUI'
import Modal from '../../components/Modal'
import {
  validateUserSignupForm,
  type UserSignupFormData,
  type UserSignupFormValidationResult,
} from '../../utils/formValidation.ts'
import { FunctionsError, httpsCallable } from 'firebase/functions'
import type { UserSignupResponse } from '../UserSignup/UserSignup.tsx'
import LoadingStateCard from '../../components/LoadingStateCard.tsx'
import TemporaryBanModal from '../../components/TemporaryBanModal'
import OrganizationPhotoEditor from './OrganizationPhotoEditor'

interface OrganizationManagementProps {
  organizationId?: string
}

interface Notice {
  type: 'success' | 'error'
  text: string
}

interface Report {
    id: string;
    post_id: string;
    offender_id: string;
    reporter_id: string;
    reporter_first_name: string;
    reporter_last_name: string;
    reason: string;
    description: string;
    status: 'Pending' | 'Resolved' | 'Dismissed';
    reported_at: Timestamp;

    action_taken?: 'No action' | 'Post deleted';
    moderator_reason?: string;
    reviewed_by?: string;
    reviewer_first_name?: string;
    reviewer_last_name?: string;
    reviewed_at?: Timestamp;
}

export interface OrgUserSignupData {
  organizationUid: string
  userFirstName: string
  userLastName: string
  userEmail: string
  userPassword: string
  memberRole: string
}

const orgRegisterUser = httpsCallable<OrgUserSignupData, UserSignupResponse>(
  functions,
  'orgRegisterUser',
)

export default function OrganizationManagement(props: OrganizationManagementProps) {
  const { organizationId: routeOrgId } = useParams()
  const organizationId = props.organizationId || routeOrgId || ''
  const { user } = useAuth()
  const { refreshOrganizations } = useOrganization()

  const [organizationName, setOrganizationName] = useState('')
  const [membershipAccess, setMembershipAccess] = useState('')
  const [organizationEmail, setOrganizationEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [roomNumber, setRoomNumber] = useState('')
  const [marketplaceEnabled, setMarketplaceEnabled] = useState(true)
  const [marketplaceLoading, setMarketplaceLoading] = useState(false)

  // Organization members
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [membersLoading, setMembersLoading] = useState(true)
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)
  const [selectedMember, setSelectedMember] = useState<OrganizationMember | null>(null)
  const [memberReports, setMemberReports] = useState<Report[]>([]);
  const [infractionsLoading, setInfractionsLoading] = useState(false);
  const [infractionsError, setInfractionsError] = useState('');
  const resolvedCount = memberReports.filter(
      (report) =>
          report.status === 'Resolved' &&
          report.action_taken === 'No action'
    ).length;
  const confirmedInfractions = memberReports.filter(
      (report) =>
          report.status === 'Resolved' &&
          report.action_taken === 'Post deleted'
    ).length;

  const [suspensionTarget, setSuspensionTarget] =
    useState<OrganizationMember | null>(null)

  const [membershipTime, setMembershipTime] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMembershipTime(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  // Organization locations
  const [locations, setLocations] = useState<OrgLocation[]>([])
  const [locationsLoading, setLocationsLoading] = useState(true)
  const [locationsError, setLocationsError] = useState('')
  const [showAddLocationModal, setShowAddLocationModal] = useState(false)
  const [removingLocationId, setRemovingLocationId] = useState<string | null>(null)
  const [locationsVersion, setLocationsVersion] = useState(0)

  const [notice, setNotice] = useState<Notice | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [userCreated, setUserCreated] = useState(false)
  const [showUserCreationModal, setShowUserCreationModal] = useState(false)

  const [form, setForm] = useState({
    userFirstName: '',
    userLastName: '',
    userEmail: '',
    password: '',
    confirmPassword: '',
    memberRole: 'User',
  })

  const [errors, setErrors] = useState<
    UserSignupFormValidationResult['errors']
  >({})

  const [touched, setTouched] = useState<
    Partial<Record<keyof UserSignupFormData, boolean>>
  >({})

  function handleBlur(field: keyof UserSignupFormData) {
    setTouched((prev) => ({
      ...prev,
      [field]: true,
    }))

    const validationResult = validateUserSignupForm({
      userFirstName: form.userFirstName,
      userLastName: form.userLastName,
      userEmail: form.userEmail,
      password: form.password,
      confirmPassword: form.confirmPassword,
    })

    setErrors((prev) => ({
      ...prev,
      [field]: validationResult.errors[field],
    }))
  }

  async function handleUserCreationSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setSubmitError('')

    if (isSubmitting) return

    const validationResult = validateUserSignupForm({
      userFirstName: form.userFirstName,
      userLastName: form.userLastName,
      userEmail: form.userEmail,
      password: form.password,
      confirmPassword: form.confirmPassword,
    })

    setErrors(validationResult.errors)

    if (!validationResult.isValid) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await orgRegisterUser({
        organizationUid: organizationId,
        userFirstName: form.userFirstName.trim(),
        userLastName: form.userLastName.trim(),
        userEmail: form.userEmail.trim(),
        userPassword: form.password,
        memberRole: form.memberRole.trim(),
      })

      if (result.data && result.data.success) {
        setIsSubmitting(false)
        setUserCreated(true)

        await fetchMembers()
      }
    } catch (error) {
      if (error instanceof FunctionsError) {
        setIsSubmitting(false)
        setSubmitError(error.message)
      } else {
        setIsSubmitting(false)
        setSubmitError('An unexpected error occurred')
      }
    }
  }

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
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

      setNotice({
        type: 'success',
        text: 'Organization settings saved successfully.',
      })
    } catch (error) {
      console.error('Error saving organization settings:', error)

      setNotice({
        type: 'error',
        text: 'Unable to save organization settings.',
      })
    }
  }
  async function viewMemberInfractions(member: OrganizationMember) {
      if (!organizationId) return;

      setSelectedMember(member);
      setMemberReports([]);
      setInfractionsError('');
      setInfractionsLoading(true);

      try{
          const reportsQuery = query(
              collection(
                  db,
                  'organizations',
                  organizationId,
                  'reports'
              ),
              where('offender_id', '==', member.user_id)
          );

          const snapshot = await getDocs(reportsQuery);
          const reportList = snapshot.docs.map((reportDoc) => ({
                id: reportDoc.id,
                ...reportDoc.data()
            })) as Report[];

          // Display newest reports first.
          reportList.sort(
              (a, b) =>
                  (b.reported_at?.toMillis() ?? 0) -
                  (a.reported_at?.toMillis() ?? 0)
          );

          setMemberReports(reportList);
        } catch (error) {
            console.error('Error retrieving member reports:', error);
            setInfractionsError('Unable to retrieve this member\'s report history.');
        } finally {
            setInfractionsLoading(false);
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

      setNotice({
        type: 'success',
        text: 'Member role updated successfully.',
      })
    } catch (error) {
      console.error('Error updating member role:', error)

      setNotice({
        type: 'error',
        text: 'Unable to update member role.',
      })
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

      setNotice({
        type: 'success',
        text: 'Member removed successfully.',
      })
    } catch (error) {
      console.error('Error removing member:', error)

      setNotice({
        type: 'error',
        text: 'Unable to remove member.',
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
      `Are you sure you want to remove "${location.name}"?`,
    )

    if (!confirmed) return

    setRemovingLocationId(location.id)
    setNotice(null)

    try {
      await removeLocation(organizationId, location.id)

      setLocations((currentLocations) =>
        currentLocations.filter((item) => item.id !== location.id),
      )

      setNotice({
        type: 'success',
        text: `Location "${location.name}" has been removed.`,
      })
    } catch (error) {
      console.error('Error removing location:', error)

      setNotice({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Unable to remove location. Please try again.',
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
          setMarketplaceEnabled(data.marketplace_enabled !== false)
          setMembershipAccess(
            data.allow_external_email ? 'Public' : 'Restricted',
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

  async function fetchMembers(isActive: () => boolean = () => true) {
    try {
      setMembersLoading(true)

      const membersList = await getOrganizationMembers(organizationId)

      if (isActive()) {
        setMembers(membersList)
      }
    } catch (error) {
      if (!isActive()) return

      console.error('Error fetching members:', error)
    } finally {
      if (isActive()) {
        setMembersLoading(false)
      }
    }
  }

  useEffect(() => {
    let active = true

    void fetchMembers(() => active)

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
          'Unable to load organization locations. Please try again.',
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

  const currentMember = members.find((member) => member.user_id === user?.uid)

  const isAdmin = currentMember?.role === 'Administrator'
  const isManager = isAdmin || currentMember?.role === 'Moderator'

  async function handleToggleMarketplaceAccess(newVal: boolean) {
    if (!isManager) {
      setNotice({
        type: 'error',
        text: 'Only Moderators and Administrators can update marketplace access.',
      })
      return
    }
    try {
      setMarketplaceLoading(true)
      await updateOrganizationMarketplaceAccess(organizationId, newVal)
      setMarketplaceEnabled(newVal)
      void refreshOrganizations()
      setNotice({
        type: 'success',
        text: `Marketplace access ${newVal ? 'enabled' : 'disabled'} successfully.`,
      })
    } catch (error) {
      console.error('Error updating marketplace access:', error)
      setNotice({
        type: 'error',
        text: 'Unable to update marketplace access. Please ensure you have Moderator or Administrator permissions.',
      })
    } finally {
      setMarketplaceLoading(false)
    }
  }

  function canSuspendMember(member: OrganizationMember) {
    const roles = ['User', 'Manager', 'Moderator', 'Administrator']

    if (!currentMember || !user) return false

    if (
      currentMember.role !== 'Moderator' &&
      currentMember.role !== 'Administrator'
    ) {
      return false
    }

    if (
      currentMember.active !== true ||
      currentMember.banned === true ||
      isOrganizationMemberSuspended(currentMember, membershipTime)
    ) {
      return false
    }

    const currentRank = roles.indexOf(currentMember.role)
    const targetRank = roles.indexOf(member.role)

    return (
      member.user_id !== user.uid &&
      member.active === true &&
      member.banned !== true &&
      !isOrganizationMemberSuspended(member, membershipTime) &&
      targetRank >= 0 &&
      currentRank > targetRank
    )
  }

  const canManageLocations = isLocationManager(currentMember?.role ?? '')

  return (
    <OrgLayout
      title="Organization Management"
      description="Manage your organization, locations, and members."
      role={currentMember?.role}
    >
      {suspensionTarget && (
        <TemporaryBanModal
          organizationId={organizationId}
          member={suspensionTarget}
          onClose={() => setSuspensionTarget(null)}
          onSuccess={() => {
            setSuspensionTarget(null)

            setNotice({
              type: 'success',
              text: 'Member temporarily suspended successfully.',
            })

            void fetchMembers()
          }}
        />
      )}
      <Stats
        items={[
          {
            label: 'Active members',
            value: members.filter((member) => member.active).length,
          },
          {
            label: 'Organization locations',
            value: locations.length,
          },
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

        {/* Marketplace Access section */}
        <Card className="app-panel">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Icon name="bag" className="size-5 text-primary" />
                <h2 className="text-lg font-semibold text-text-primary">
                  Marketplace Access
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Control whether members of this organization can view, search,
                and transfer eligible found items to the community marketplace.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span
                className={`text-sm font-medium ${
                  marketplaceEnabled ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                {marketplaceEnabled ? 'Enabled' : 'Disabled'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={marketplaceEnabled}
                disabled={!isManager || marketplaceLoading}
                onClick={() =>
                  void handleToggleMarketplaceAccess(!marketplaceEnabled)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                  marketplaceEnabled ? 'bg-primary' : 'bg-muted'
                }`}
              >
                <span className="sr-only">Toggle Marketplace Access</span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    marketplaceEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
          {!isManager && (
            <p className="mt-3 text-xs text-muted-foreground italic">
              Only organization Administrators and Moderators can change this
              setting.
            </p>
          )}
        </Card>

        <Card className="app-panel">
          <div className="app-section-title">
            <h2>Members</h2>
            {!membersLoading && isAdmin && (
              <button
                type="button"
                className="button-primary shrink-0"
                onClick={() => setShowUserCreationModal(true)}
              >
                <Icon name="plus" className="size-4" />
                Create User
              </button>
            )}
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
                  <th scope="col">Moderation</th>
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
                          <button
                              type="button"
                              className="text-left font-medium hover:text-primary hover:underline"
                              onClick={(event) => {
                                  event.stopPropagation();
                                  void viewMemberInfractions(member);
                              }}
                          >
                              {member.first_name} {member.last_name}
                          </button>
                          {member.user_id === user?.uid && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </td>

                      <td>{member.role}</td>

                      <td>
                        {member.banned ? (
                          <span className="text-red-600">Banned</span>
                        ) : !member.active ? (
                          <span>Inactive</span>
                        ) : isOrganizationMemberSuspended(
                            member,
                            membershipTime,
                          ) ? (
                          <div>
                            <span className="font-medium text-red-600">
                              Suspended
                            </span>

                            {typeof member.suspended_until?.toDate ===
                              'function' && (
                              <p className="text-xs text-muted-foreground">
                                Until{' '}
                                {member.suspended_until
                                  .toDate()
                                  .toLocaleString()}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span>Active</span>
                        )}
                      </td>

                      <td onClick={(event) => event.stopPropagation()}>
                        {updatingMemberId !== member.user_id && (
                          <select
                            value={member.role}
                            className="filter-select"
                            onChange={(event) =>
                              void handleRoleChange(
                                member.user_id,
                                event.target.value,
                              )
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

                      <td onClick={(event) => event.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => void handleRemoveMember(member.user_id)}
                          disabled={
                            member.user_id === user?.uid ||
                            member.role === 'Administrator'
                          }
                          className="button-secondary"
                        >
                          Remove
                        </button>
                        {canSuspendMember(member) && (
                          <button
                            type="button"
                            className="button-secondary ml-2 text-red-600"
                            onClick={() => setSuspensionTarget(member)}
                          >
                            Suspend
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {!membersLoading && isAdmin && <OrganizationPhotoEditor key={organizationId} organizationId={organizationId} name={organizationName} />}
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

              <label>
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
          onSuccess={(newName) => {
            setShowAddLocationModal(false)

            reloadLocations()

            setNotice({
              type: 'success',
              text: `Added new location "${newName}".`,
            })
          }}
        />
      )}

      {showUserCreationModal && (
        <Modal
          title="Create New User"
          onClose={() => setShowUserCreationModal(false)}
        >
          {isSubmitting ? (
            <LoadingStateCard
              header="Creating User Account"
            />
          ) : !userCreated && submitError.trim().length > 0 ? (
            <Card className="p-8">
              <div
                role="alert"
                aria-live="assertive"
                className="min-h-76 flex flex-col items-center justify-center text-center"
              >
                <div className="relative w-14 h-7 mb-6" aria-hidden="true">
                  <span className="text-4xl">❌</span>
                </div>

                <h2 className="text-2xl font-serif text-primary mb-2">
                  User Registration Failed
                </h2>

                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                    {submitError}
                  </p>

                  <button
                    type="button"
                    className="px-5 py-2 text-sm font-semibold rounded-(--radius) bg-primary text-primary-foreground hover:bg-(--primary-hover) transition-colors"
                    onClick={() => setSubmitError('')}
                  >
                    OK
                  </button>
                </div>
              </div>
            </Card>
          ) : userCreated ? (
            <Card className="p-8">
              <div
                role="status"
                aria-live="polite"
                className="min-h-76 flex flex-col items-center justify-center text-center"
              >
                <div className="relative w-14 h-7 mb-6" aria-hidden="true">
                  <span className="text-4xl">✅</span>
                </div>

                <h2 className="text-2xl font-serif text-primary mb-2">
                  User Account Created
                </h2>

                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                    The user account was successfully registered and added to your
                    organization.
                  </p>

                  <button
                    type="button"
                    className="px-5 py-2 text-sm font-semibold rounded-(--radius) bg-primary text-primary-foreground hover:bg-(--primary-hover) transition-colors"
                    onClick={() => setShowUserCreationModal(false)}
                  >
                    Done
                  </button>
                </div>
              </div>
            </Card>
          ) : (
            <form
              onSubmit={handleUserCreationSubmit}
              className="flex flex-col gap-5"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground">
                    User Information
                  </h2>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      label="First name"
                      id="userFirstName"
                      placeholder="Jane"
                      value={form.userFirstName}
                      error={
                        touched.userFirstName ? errors.userFirstName : undefined
                      }
                      onBlur={() => handleBlur('userFirstName')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          userFirstName: value,
                        }))
                      }
                    />

                    <FormField
                      label="Last name"
                      id="userLastName"
                      placeholder="Smith"
                      value={form.userLastName}
                      error={
                        touched.userLastName ? errors.userLastName : undefined
                      }
                      onBlur={() => handleBlur('userLastName')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          userLastName: value,
                        }))
                      }
                    />
                  </div>

                  <FormField
                    label="Email address"
                    id="userEmail"
                    type="email"
                    placeholder="jane@exampleorg.com"
                    value={form.userEmail}
                    error={touched.userEmail ? errors.userEmail : undefined}
                    onBlur={() => handleBlur('userEmail')}
                    onChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        userEmail: value,
                      }))
                    }
                  />

                  <FormField
                    label="Password"
                    id="password"
                    type="password"
                    placeholder="At least 6 characters"
                    value={form.password}
                    error={touched.password ? errors.password : undefined}
                    onBlur={() => handleBlur('password')}
                    onChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        password: value,
                      }))
                    }
                  />

                  <FormField
                    label="Confirm password"
                    id="confirmPassword"
                    type="password"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    error={
                      touched.confirmPassword
                        ? errors.confirmPassword
                        : undefined
                    }
                    onBlur={() => handleBlur('confirmPassword')}
                    onChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        confirmPassword: value,
                      }))
                    }
                  />

                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="memberRole"
                      className="text-sm font-medium"
                    >
                      User role
                    </label>

                    <select
                      id="memberRole"
                      value={form.memberRole}
                      className="filter-select h-11"
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          memberRole: event.target.value,
                        }))
                      }
                    >
                      <option value="User">User</option>
                      <option value="Moderator">Moderator</option>
                      <option value="Administrator">Administrator</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-8 py-3 rounded-(--radius) bg-primary text-primary-foreground font-semibold text-sm hover:bg-(--primary-hover) transition-colors shadow-md disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              >
                Create Account
              </button>
            </form>
          )}
        </Modal>
      )}
        {selectedMember && (
            <Modal
                title={`${selectedMember.first_name} ${selectedMember.last_name} — Infraction History`}
                onClose={() => {
                    setSelectedMember(null);
                    setMemberReports([]);
                    setInfractionsError('');
                }}
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        {/* Confirmed Infractions */}
                        <div className="rounded-lg border bg-secondary/50 p-4">
                            <p className="text-sm text-muted-foreground">
                                Confirmed Infractions
                            </p>
                            <p className="text-3xl font-bold text-primary">
                                {infractionsLoading ? '—' : confirmedInfractions}
                            </p>
                        </div>
                        {/* No Action Taken */}
                        <div className="rounded-lg border bg-secondary/50 p-4">
                            <p className="text-sm text-muted-foreground">
                                No Action Taken
                            </p>
                            <p className="text-3xl font-bold text-primary">
                                {infractionsLoading ? '—' : resolvedCount}
                            </p>
                        </div>
                    </div>
                    {infractionsLoading ? (
                        <p>Loading report history...</p>
                    ) : infractionsError ? (
                        <p className="text-red-600">{infractionsError}</p>
                    ) : memberReports.length === 0 ? (
                        <p className="text-muted-foreground">
                            This member has no report history.
                        </p>
                    ) : (
                        memberReports.map((report) => (
                            <div
                                key={report.id}
                                className="rounded-lg border p-4 space-y-2"
                            >
                                <p>
                                    <strong>Reason:</strong> {report.reason}
                                </p>

                                <p>
                                    <strong>Status:</strong> {report.status}
                                </p>

                                <p>
                                    <strong>Outcome:</strong>{' '}
                                    {report.status === 'Pending'
                                        ? 'Under review'
                                        : report.action_taken === 'Post deleted'
                                            ? 'Confirmed infraction'
                                            : 'No infraction'}
                                </p>

                                <p>
                                    <strong>Date reported:</strong>{' '}
                                    {report.reported_at?.toDate().toLocaleString() ?? '—'}
                                </p>

                                {report.moderator_reason && (
                                    <p>
                                        <strong>Moderator explanation:</strong>{' '}
                                        {report.moderator_reason}
                                    </p>
                                )}
                            </div>
                        ))
                    )}

                </div>
            </Modal>
        )}
    </OrgLayout>
  )
}
