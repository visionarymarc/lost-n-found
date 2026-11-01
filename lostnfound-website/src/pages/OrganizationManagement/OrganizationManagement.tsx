import {useState, useEffect } from 'react'
import {doc, getDoc, updateDoc} from 'firebase/firestore'
import {db} from '../../firebase/config'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import {useAuth} from '../../context/auth';
import {getOrganizationMembers, updateMemberRole, removeOrganizationMember, type OrganizationMember} from '../../services/organizationService.ts';
import {OrgLayout, Stats} from './OrgUI'

interface OrganizationManagementProps{
    organizationId: string;
}

export default function OrganizationManagement({organizationId}: OrganizationManagementProps) {
    const {user} = useAuth();
    const [organizationName, setOrganizationName] = useState('')
    const [membershipAccess, setMembershipAccess] = useState('')
    const [organizationEmail, setOrganizationEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [roomNumber, setRoomNumber] = useState('');
    const [members, setMembers] = useState<OrganizationMember[]>([]);
    const [membersLoading, setMembersLoading] = useState(true);

    async function handleSaveSettings(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        try {
            const organizationRef = doc(db, 'organizations', organizationId);
            await updateDoc(organizationRef, {
                organization_name: organizationName,
                organization_email: organizationEmail,
                org_phone_number: phoneNumber,
                org_room_number: roomNumber,
                allow_external_email: membershipAccess === 'Public'
            });
            alert('Organization settings saved!');
        } catch (error) {
            console.error('Error saving organization settings:', error);
            alert('Unable to save organization settings.');
        }
    }

    async function handleRoleChange(memberId: string, newRole: string) {
        try {
            await updateMemberRole(organizationId, memberId, newRole);
            setMembers((currentMembers) =>
                currentMembers.map((member) =>
                    member.user_id === memberId
                        ? { ...member, role: newRole }
                        : member
                )
            );
        } catch (error) {
            console.error('Error updating member role:', error);
            alert('Unable to update member role.');
        }
    }

    async function handleRemoveMember(memberId: string) {
        const confirmed = window.confirm(
            'Are you sure you want to remove this member from the organization?'
        );

        if (!confirmed) return;

        try {
            await removeOrganizationMember(organizationId, memberId);

            setMembers((currentMembers) =>
                currentMembers.filter((member) => member.user_id !== memberId)
            );

        } catch (error) {
            console.error('Error removing member:', error);
            alert('Unable to remove member.');
        }
    }

    useEffect(() => {
        async function fetchOrganization() {
            try {
                const organizationRef = doc(db, 'organizations', organizationId);
                const organizationSnapshot = await getDoc(organizationRef);

                if (organizationSnapshot.exists()) {
                    const data = organizationSnapshot.data();
                    setOrganizationName(data.organization_name ?? '');
                    setOrganizationEmail(data.organization_email ?? '');
                    setPhoneNumber(data.org_phone_number ?? '');
                    setRoomNumber(data.org_room_number ?? '');
                    setMembershipAccess(data.allow_external_email ? 'Public' : 'Restricted');
                }
            } catch (error) {
                console.error('Error loading organization:', error);
            }
        }
        fetchOrganization();
    }, [organizationId]);

    useEffect(() => {
        async function fetchMembers() {
            try {
                setMembersLoading(true);
                const membersList = await getOrganizationMembers(organizationId);
                setMembers(membersList);
            } catch (error) {
                console.error('Error fetching members:', error);
            } finally {
                setMembersLoading(false);
            }
        }
        fetchMembers();
    }, [organizationId]);

    return (
        <OrgLayout
            title="Organization Admin"
            description="Manage your organization and its members."
        >
            {/* Statistics: connect to real organization data later. */}
            <Stats
                items={[
                    {
                        label: 'Active members',
                        value: members.filter((member) => member.active).length
                    }
                ]}
            />



            {/* Bottom row — access requests and settings */}
            <div className="preview-split">
                <Card className="app-panel">
                    <div className="app-section-title">
                        <h2>Members</h2>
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
                                            {member.first_name} {member.last_name}
                                        </td>
                                        <td>{member.role}</td>
                                        <td>{member.active ? 'Active' : 'Inactive'}</td>
                                        <td>
                                            <select
                                                value={member.role}
                                                onChange={(event) =>
                                                    handleRoleChange(member.user_id, event.target.value)
                                                }
                                                disabled={member.role === 'Administrator'}
                                                aria-label={`Change role for ${member.first_name} ${member.last_name}`}
                                            >
                                                <option value="Administrator">Administrator</option>
                                                <option value="User">User</option>
                                            </select>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveMember(member.user_id)}
                                                disabled={member.user_id === user?.uid || member.role == "Administrator"}
                                                className="app-button secondary"
                                            >
                                                Remove
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>
                </Card>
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

                        <FormField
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

                        <label className="app-field">
                            <span>Membership access</span>
                            <select
                                value={membershipAccess}
                                onChange={(event) => setMembershipAccess(event.target.value)}
                            >
                                <option value="">Select membership access</option>
                                <option value="Restricted">Restricted</option>
                                <option value="Public">Public</option>
                            </select>
                        </label>

                        <div className="app-actions">
                            <button type="submit" className="app-button">
                                Save settings
                            </button>
                            <button
                                type="button"
                                className="app-button secondary"
                                onClick={() => {
                                    setOrganizationName('')
                                    setMembershipAccess('')
                                }}
                            >
                                Cle<>a</>r
                            </button>
                        </div>
                    </form>
                </Card>
            </div>
        </OrgLayout>
    )
}
