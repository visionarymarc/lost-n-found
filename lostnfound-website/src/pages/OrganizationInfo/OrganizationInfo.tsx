import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import Logo from '../../components/Logo'
import Footer from '../../components/Footer'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import {
  createLostFoundService,
  type Organization,
} from '../../services/lostFound'

function OrganizationInfo() {
  const { user, loading: authLoading } = useAuth()

  const [organization, setOrganization] =
    useState<Organization | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    let active = true

    const service = createLostFoundService(db, user.uid)

    service
      .getMyOrganization()
      .then(data => {
        if (active) {
          setOrganization(data)
        }
      })
      .catch(error => {
        console.error('Unable to load organization:', error)

        if (active) {
          setError('Could not load organization information.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [user])

  if (authLoading) {
    return (
      <main
        className="grid min-h-screen place-items-center text-muted-foreground"
        role="status"
      >
        Loading organization information…
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (loading) {
    return (
      <main
        className="grid min-h-screen place-items-center text-muted-foreground"
        role="status"
      >
        Loading organization information…
      </main>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-6 py-5">
          <Link to="/loggedin" aria-label="Return to home">
            <Logo size="sm" />
          </Link>
        </div>
      </header>

      <main className="flex-1 px-6 py-16">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8">
            <Link
              to="/loggedin"
              className="mb-6 inline-block text-sm font-semibold text-primary hover:underline"
            >
              ← Back to Home
            </Link>

            <p className="text-sm font-semibold text-accent mb-2">
              Lost & Found
            </p>

            <h1 className="text-4xl font-serif text-primary">
              Organization Information
            </h1>

            <p className="text-muted-foreground mt-3">
              Contact information for your organization&apos;s Lost & Found office.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-card border border-border rounded-(--radius) p-8"
            >
              <p>{error}</p>
            </div>
          )}

          {!error && !organization && (
            <div className="bg-card border border-border rounded-(--radius) p-8">
              <h2 className="text-2xl font-serif text-primary">
                No organization found
              </h2>

              <p className="mt-3 text-muted-foreground">
                You are not currently associated with an organization.
              </p>
            </div>
          )}

          {!error && organization && (
            <div className="bg-card border border-border rounded-(--radius) p-8 shadow-sm">
              <h2 className="text-3xl font-serif text-foreground mb-8">
                {organization.organization_name}
              </h2>

              <div className="space-y-6">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">
                    Contact Email
                  </p>

                  <a
                    href={`mailto:${organization.organization_email}`}
                    className="text-lg mt-1 inline-block text-primary hover:underline"
                  >
                    {organization.organization_email}
                  </a>
                </div>

                <div>
                  <p className="text-sm font-semibold text-muted-foreground">
                    Phone Number
                  </p>

                  <a
                    href={`tel:${organization.org_phone_number}`}
                    className="text-lg mt-1 inline-block text-primary hover:underline"
                  >
                    {organization.org_phone_number}
                  </a>
                </div>

                <div>
                  <p className="text-sm font-semibold text-muted-foreground">
                    Office / Location
                  </p>

                  <p className="text-lg mt-1">
                    {organization.org_room_number}
                  </p>
                </div>
              </div>
            </div>
          )}

          <p className="mt-6 text-sm text-muted-foreground">
            Additional organization details, including images and expanded location information, are being developed as part of the ongoing design.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default OrganizationInfo