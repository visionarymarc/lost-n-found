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

export default function Community() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const selectedId = params.get('organization')
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!user) return
    let active = true
    createLostFoundService(db, user.uid)
      .getMyOrganizations()
      .then((value) => {
        if (active) {
          setOrganizations(value)
          setLoading(false)
          setError('')
        }
      })
      .catch(() => {
        if (active) {
          setError(
            'Your communities could not be loaded. Check your connection and try again.',
          )
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [user, version])
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">FAMILIAR PLACES. HELPFUL PEOPLE.</p>
          <h1>My community</h1>
          <p>A shared space for the places you belong.</p>
        </div>
        <Link to="/help" className="button-secondary">
          How membership works
          <Icon name="help" className="size-4" />
        </Link>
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
          description="Ask your campus or workplace administrator to add your account to their organization. Once your membership is active, its posts and contact information will appear here."
          icon="building"
        >
          <Link to="/help" className="button-primary">
            Read the membership guide
          </Link>
          <Link to="/org-signup" className="button-secondary">
            Register an organization
          </Link>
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
                <span className="member-chip !bg-white/15 !text-white">
                  Active member
                </span>
              </div>
              <div className="p-7">
                <h2 className="text-3xl text-primary">
                  {org.organization_name}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your local lost-and-found connection.
                </p>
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
                          {org.org_phone_number}
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/loggedin" className="button-primary">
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
      <p className="mt-7 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
        <Icon name="shield" className="mt-1 size-4" />
        Memberships are managed by your organization. Contact its administrator
        if your access needs to be updated.
      </p>
    </AppShell>
  )
}
