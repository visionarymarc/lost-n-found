import MarketplaceImpact from './MarketplaceImpact'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import {
  createLostFoundService,
  type Organization,
} from '../../services/lostFound'
import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'
import { isLocationManager } from '../../services/locations'
import Modal from '../../components/Modal'
import { useOrganizationFeed } from '../../hooks/useOrganizationFeed'
import OrganizationList from '../../components/OrganizationList'

export default function Community() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const selectedId = params.get('organization')
  const organizationFeed = useOrganizationFeed()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [cannotJoinOrg, setCannotJoinOrg] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [showOrgListModal, setOrgListModal] = useState(false)

  async function loadMyOrganizations(isActive: () => boolean = () => true) {
    if (!user) {
      setOrganizations([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const service = createLostFoundService(db, user.uid)

      const cannotJoin = await service.cannotJoinOrg()
      const myOrganizations = await service.getMyOrganizations()

      if (!isActive()) return

      setCannotJoinOrg(cannotJoin)
      setOrganizations(myOrganizations)
    } catch {
      if (isActive()) {
        setError(
          'Your communities could not be loaded. Check your connection and try again.',
        )
      }
    } finally {
      if (isActive()) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    let active = true

    loadMyOrganizations(() => active)

    return () => {
      active = false
    }
  }, [user, version])
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">FAMILIAR PLACES. HELPFUL PEOPLE.</p>
          <h1>My communities</h1>
          <p>A shared space for the places you belong.</p>
        </div>
        <div className="flex gap-4">
          {organizations.length !== 0 ?
            <button className="button-primary" disabled={cannotJoinOrg || loading} onClick={() => setOrgListModal(prev => !prev)}>
              Join an Organization
              <Icon name="plus" className="size-4" />
            </button> : null
          }
          <Link to="/help" className="button-secondary">
            How membership works
            <Icon name="help" className="size-4" />
          </Link>
        </div>
      </div>
      {loading ? (
        <p
          role="status"
          className="surface p-10 text-center text-muted-foreground"
        >
          Finding your communities…
        </p>
      ) : error ? (
        <FeedbackState error title="Let's try that again" description={error}>
          <button
            className="button-primary"
            onClick={() => {
              setError('')
              setLoading(true)
              setVersion((value) => value + 1)
            }}
          >
            Try again
          </button>
        </FeedbackState>
      ) : organizations.length === 0 ? (
        <FeedbackState
          title="Let's get you connected"
          description="Press Join an Organization to see a list of public organization communities to join. Once you join an organization, its contact information will appear here and you will be able to see its posts."
          icon="building"
        >
          <button className="button-primary" disabled={cannotJoinOrg || loading} onClick={() => setOrgListModal(prev => !prev)}>
            Join an Organization
            <Icon name="plus" className="size-4" />
          </button>
        </FeedbackState>
      ) : selectedId && !organizations.some((org) => org.id === selectedId) ? (
        <FeedbackState title="This organization isn't available" description="You can view organizations where you have an active membership." icon="building">
          <Link to="/info" className="button-primary">View my communities</Link>
        </FeedbackState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {organizations.filter((org) => !selectedId || org.id === selectedId).map((org) => (
            <section key={org.id} className="surface overflow-hidden">
              <div className="community-cover">
                <span className="rounded-2xl bg-white/15 p-4">
                  <Icon name="building" className="size-8" />
                </span>
                <span className="member-chip bg-white/15! text-white!">
                  Active member
                </span>
              </div>
              <div className="p-7">
                <h2 className="text-3xl text-primary">
                  {org.organization_name}
                </h2>
                <dl className="mt-6 space-y-5">
                  {org.role && (
                    <div>
                      <dt className="eyebrow">Your Role</dt>
                      <dd className="mt-2 text-sm font-medium">{org.role}</dd>
                    </div>
                  )}
                  {org.org_room_number && (
                    <div>
                      <dt className="eyebrow">Office / collection point</dt>
                      <dd className="mt-2 flex items-start gap-2 text-sm">
                        <Icon name="pin" className="size-4" />
                        {org.org_room_number}
                      </dd>
                    </div>
                  )}
                  {org.organization_email && (
                    <div>
                      <dt className="eyebrow">Email the team</dt>
                      <dd className="mt-2">
                        <a
                          className="break-all text-sm font-medium text-primary hover:underline"
                          href={`mailto:${org.organization_email}`}
                        >
                          {org.organization_email}
                        </a>
                      </dd>
                    </div>
                  )}
                  {org.org_phone_number && (
                    <div>
                      <dt className="eyebrow">Give them a call</dt>
                      <dd className="mt-2">
                        <a
                          className="text-sm font-medium text-primary hover:underline"
                          href={`tel:${org.org_phone_number.replace(/[^+0-9]/g, '')}`}
                        >
                          {String(org.org_phone_number).replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3')}
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
                <MarketplaceImpact orgId={org.id} />
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/loggedin" 
                  state={{ selectedOrgId: org.id }}
                  className="button-primary">
                    Browse community posts
                    <Icon name="arrow" className="size-4" />
                  </Link>
                  <Link to="/report/new" className="button-secondary">
                    Post an item
                  </Link>
                  {isLocationManager(org.role) && (
                    <Link
                      to={`/organization-management/${org.id}`}
                      className="button-secondary"
                    >
                      <Icon name="shield" className="size-4" />
                      Manage organization
                    </Link>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
      {cannotJoinOrg ?
        <p className="mt-7 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
          <Icon name="shield" className="mt-1 size-4" />
          Memberships are managed by your organization. Contact your administrator
          if your access needs to be updated.
        </p> : null
      }
      {showOrgListModal ?
        <Modal
          title="Select an organization"
          onClose={() => {
            if (showOrgListModal) setOrgListModal(false)
          }}
        ><OrganizationList
            feed={organizationFeed}
            onJoinSuccess={() => {
              setOrgListModal(false)
              setVersion((value) => value + 1)
            }}
          />
        </Modal> : null
      }
    </AppShell>
  )
}
