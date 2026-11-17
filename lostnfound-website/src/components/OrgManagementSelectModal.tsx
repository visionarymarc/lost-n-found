import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from './Modal'
import Icon from './Icon'
import { useAuth } from '../context/auth'
import { db } from '../firebase/config'
import {
  createLostFoundService,
  type Organization,
} from '../services/lostFound'
import { isLocationManager } from '../services/locations'

interface OrgManagementSelectModalProps {
  onClose: () => void
}

export default function OrgManagementSelectModal({
  onClose,
}: OrgManagementSelectModalProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [selectedOrgId, setSelectedOrgId] = useState<string>('')
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    let active = true

    createLostFoundService(db, user.uid)
      .getMyOrganizations()
      .then((orgs) => {
        if (!active) return
        const managedOrgs = orgs.filter((org) => isLocationManager(org.role))
        setOrganizations(managedOrgs)
        if (managedOrgs.length > 0) {
          setSelectedOrgId(managedOrgs[0].id)
        }
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        console.error('Failed to load organizations for management:', err)
        setError('Could not load your organizations. Please check your connection.')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [user])

  function handleProceed() {
    if (!selectedOrgId) return
    onClose()
    navigate(`/organization-management/${selectedOrgId}`)
  }

  return (
    <Modal title="Organization management" onClose={onClose}>
      <p className="text-sm leading-6 text-muted-foreground">
        Select an organization you manage to review members, update roles, and
        manage building and campus locations.
      </p>

      {loading ? (
        <div className="py-8 text-center text-sm text-muted-foreground" role="status">
          <span className="loading-spinner inline-block size-6 mb-3" />
          <p>Checking your organization management access…</p>
        </div>
      ) : error ? (
        <div className="mt-5 space-y-4">
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
          <button type="button" className="button-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      ) : organizations.length === 0 ? (
        <div className="mt-5 space-y-4 rounded-(--radius) border border-border bg-card/50 p-6 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon name="shield" className="size-6" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              No managed organizations found
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              You must have an active <strong>Administrator</strong> or{' '}
              <strong>Moderator</strong> role within an organization to access its
              management tools.
            </p>
          </div>
          <div className="pt-2">
            <button type="button" className="button-secondary" onClick={onClose}>
              Dismiss
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="manage-org-select"
              className="text-sm font-medium text-foreground"
            >
              Select organization
            </label>
            <select
              id="manage-org-select"
              className="h-11 px-4 rounded-(--radius) border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-shadow"
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.organization_name} ({org.role || 'Manager'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-3">
            <button
              type="button"
              className="button-secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button-primary"
              disabled={!selectedOrgId}
              onClick={handleProceed}
            >
              Manage organization
              <Icon name="arrow" className="size-4" />
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
