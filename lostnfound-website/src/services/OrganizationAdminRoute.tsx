import { useParams } from 'react-router-dom';
import OrganizationManagement from '../pages/OrganizationManagement/OrganizationManagement';

//wrapper class to pass an organizations id into organization management page
export default function OrganizationAdminRoute() {
    const { organizationId } = useParams();
    if (!organizationId) {
        return <p>Organization not found.</p>;
    }
    return <OrganizationManagement organizationId={organizationId} />;
}