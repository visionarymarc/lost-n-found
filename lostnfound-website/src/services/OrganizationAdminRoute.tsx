import { Link, useParams } from 'react-router-dom';
import OrganizationManagement from '../pages/OrganizationManagement/OrganizationManagement';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/auth';
import FeedbackState from '../components/FeedbackState';

//wrapper class to pass an organizations id into organization management page
export default function OrganizationAdminRoute() {
  const { organizationId } = useParams()
  const { user } = useAuth()

  const [authorized, setAuthorized] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkAccess() {
      if (!user || !organizationId) {
        setLoading(false)
        return
      }

      try {
        const memberRef = doc(
          db,
          'organizations',
          organizationId,
          'organization_members',
          user.uid
        )

        const memberSnapshot = await getDoc(memberRef)

        if (memberSnapshot.exists()) {
          const data = memberSnapshot.data()

          setAuthorized(
            data.active === true &&
            ['Administrator', 'Moderator'].includes(data.role)
          )
        }
      } catch (error) {
        console.error('Error checking organization access:', error)
      } finally {
        setLoading(false)
      }
    }

    checkAccess()
  }, [user, organizationId])

  if (loading) return <p>Checking permissions...</p>

  if (!authorized) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-20">
        <FeedbackState
          title="A little lost? Let's get you home."
          description="We couldn't find this page. Your next happy reunion might be just around the corner."
          icon="compass"
        >
          <Link to="/loggedin" className="button-primary">
            Back to home
          </Link>
        </FeedbackState>
      </main>
    )
  }

  if (!organizationId) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-20">
        <FeedbackState
          title="A little lost? Let's get you home."
          description="We couldn't find this page. Your next happy reunion might be just around the corner."
          icon="compass"
        >
          <Link to="/loggedin" className="button-primary">
            Back to home
          </Link>
        </FeedbackState>
      </main>
    )
  }

  return <OrganizationManagement organizationId={organizationId} />
}