import {useEffect, useState} from 'react'
import {
    collectionGroup,
    getDocs,
    getDoc,
    query,
    where,
} from 'firebase/firestore'
import {db} from '../firebase/config'
import {useAuth} from '../context/auth'
import Modal from './Modal'

interface Organization {
    id: string
    name: string
}

interface OrganizationSelectionProps {
    onClose: () => void
    onSelect: (organizationId: string) => void
}

export default function OrganizationSelection({onClose, onSelect}: OrganizationSelectionProps) {
    const {user} = useAuth()
    const [organizations, setOrganizations] = useState<Organization[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function loadOrganizations() {
            if (!user) {
                setLoading(false)
                return
            }

            try {
                setError('')
                const membershipsQuery = query(
                    collectionGroup(db, 'organization_members'),
                    where('user_id', '==', user.uid)
                )

                const membershipsSnapshot = await getDocs(membershipsQuery)
                const adminMemberships = membershipsSnapshot.docs.filter(
                    (membershipDoc) => {
                        const data = membershipDoc.data()
                        return (
                            data.active === true &&
                            data.role === 'Administrator'
                        )
                    }
                )

                const results = await Promise.all(
                    adminMemberships.map(async (membershipDoc) => {
                        const organizationRef = membershipDoc.ref.parent.parent
                        if (!organizationRef) return null
                        const organizationSnapshot = await getDoc(organizationRef)
                        if (!organizationSnapshot.exists()) return null
                        return {
                            id: organizationSnapshot.id,
                            name:
                                organizationSnapshot.data().organization_name ??
                                'Unnamed organization',
                        }
                    })
                )
                setOrganizations(
                    results.filter(
                        (org): org is Organization => org !== null
                    )
                )
            } catch (err) {
                console.error('Error loading organizations:', err)
                setError('Unable to load your organizations.')
            } finally {
                setLoading(false)
            }
        }
        loadOrganizations()
    }, [user])

    return (
        <Modal
            title="Select an organization to manage"
            onClose={onClose}
        >
            <p className="mb-6 text-gray-800">
                Choose an organization where you have an Administrator role.
            </p>

            {loading ? (
                <p>Loading organizations...</p>
            ) : error ? (
                <p role="alert">{error}</p>
            ) : organizations.length === 0 ? (
                <p className="py-8 text-center text-gray-800">
                    No organizations found to manage
                </p>
            ) : (
                <div className="flex flex-col gap-3">
                    {organizations.map((organization) => (
                        <button
                            key={organization.id}
                            type="button"
                            className="organization-option"
                            onClick={() => onSelect(organization.id)}
                        >
                            <span>{organization.name}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    ))}
                </div>
            )}
        </Modal>
    )
}