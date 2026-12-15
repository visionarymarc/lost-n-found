
import Card from '../../components/Card'
import { OrgLayout, Stats } from '../OrganizationManagement/OrgUI'
import {useParams, useSearchParams} from "react-router-dom";
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth';
import { useEffect, useRef, useState } from 'react';
import {
    collection,
    query,
    where,
    orderBy,
    onSnapshot,
    doc,
    getDoc,
    type Timestamp
} from 'firebase/firestore'
import Modal from "../../components/Modal.tsx";
import { resolveModerationReport } from '../../services/moderation'
import { FirebaseError } from 'firebase/app'

interface OrganizationMember {
    user_id: string;
    first_name: string;
    last_name: string;
    role: string;
    active: boolean;
    banned?: boolean;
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

interface ReportedPost {
    id: string;
    post_title: string;
    post_body: string;
    item_category: string;
    item_location: string;
    item_type: string;
    author_id: string;
    first_name: string;
    last_name: string;
}

export default function ModerationLanding() {
    const {organizationId} = useParams();
    const {user, loading} = useAuth();
    const [member, setMember] = useState<OrganizationMember | null>(null);
    const [checkingAccess, setCheckingAccess] = useState(true);
    const [authorized, setAuthorized] = useState(false);
    const [reports, setReports] = useState<Report[]>([]);
    const [reportsLoading, setReportsLoading] = useState(true);
    const [reportsError, setReportsError] = useState('');
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);
    const [reportedPost, setReportedPost] = useState<ReportedPost | null>(null);
    const [postLoading, setPostLoading] = useState(false);
    const [postError, setPostError] = useState('');
    const [moderatorReason, setModeratorReason] = useState('');
    const [actionBusy, setActionBusy] = useState(false);
    const [actionError, setActionError] = useState('');
    const [resolvedReports, setResolvedReports] = useState<Report[]>([]);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [historyError, setHistoryError] = useState('');
        // report opened from a moderator notification
    const [searchParams] = useSearchParams();
    const linkedReportId = searchParams.get('reportId');
    const openedLinkedReportId = useRef<string | null>(null);

    async function viewReport(report: Report) {
        if (!organizationId) return

        setSelectedReport(report)
        setReportedPost(null)
        setModeratorReason('')
        setPostError('')
        setPostLoading(true)
        setActionError('');
        try {
            const postRef = doc(
                db,
                'organizations',
                organizationId,
                'posts',
                report.post_id
            )

            const postSnapshot = await getDoc(postRef)
            console.log('Retrieved post:', postSnapshot.data());
            console.log('First name:', postSnapshot.data()?.first_name);
            console.log('Last name:', postSnapshot.data()?.last_name);

            if (!postSnapshot.exists()) {
                setPostError('The reported post could not be found. It may have been removed.')
                return
            }

            setReportedPost({
                id: postSnapshot.id,
                ...postSnapshot.data()
            } as ReportedPost)


        } catch (error) {
            console.error('Error retrieving reported post:', error)
            setPostError('Unable to retrieve the reported post.')
        } finally {
            setPostLoading(false)
        }
    }

    function viewResolvedReport(report: Report) {
        setSelectedReport(report);
        setReportedPost(null);
        setPostError('');
        setModeratorReason('');
        setActionError('');
    }
    async function handleReportAction(action: 'No action' | 'Post deleted') {
        if (!selectedReport || !organizationId || !user || actionBusy) return

        const reason = moderatorReason.trim()

        if (!reason) {
            setActionError('Please provide a reason for this action.')
            return
        }

        setActionBusy(true)
        setActionError('')

        try {
            const result = await resolveModerationReport({
                organizationId,
                reportId: selectedReport.id,
                action,
                reason,
            })

            if (!result.success) {
                throw new Error('Moderation action failed.')
            }

            setSelectedReport(null)
            setReportedPost(null)
            setModeratorReason('')
            setActionError('')
        } catch (error) {
            console.error('Error processing report:', error)

            if (error instanceof FirebaseError) {
                switch (error.code) {
                    case 'functions/permission-denied':
                        setActionError(
                            'You are not authorized to perform this action.'
                        )
                        break

                    case 'functions/failed-precondition':
                        setActionError(
                            'This report can no longer be processed. Refresh and try again.'
                        )
                        break

                    case 'functions/not-found':
                        setActionError(
                            'The report or reported post no longer exists.'
                        )
                        break

                    case 'functions/unauthenticated':
                        setActionError(
                            'Your session has expired. Please sign in again.'
                        )
                        break

                    case 'functions/invalid-argument':
                        setActionError(
                            'Please check the moderation reason and try again.'
                        )
                        break

                    default:
                        setActionError(
                            'Unable to process this report. Please try again.'
                        )
                }
            } else {
                setActionError(
                    'Unable to process this report. Please try again.'
                )
            }
        } finally {
            setActionBusy(false)
        }
    }



    useEffect(() => {
        async function checkAccess() {
            if (loading) return;
            setCheckingAccess(true);

            if (!user || !organizationId) {
                setMember(null);
                setAuthorized(false);
                setCheckingAccess(false);
                return;
            }
            try {
                const memberRef = doc(
                    db,
                    'organizations',
                    organizationId,
                    'organization_members',
                    user.uid
                );

                const memberSnapshot = await getDoc(memberRef);

                if (!memberSnapshot.exists()) {
                    setMember(null);
                    setAuthorized(false);
                    return;
                }

                const memberData =
                    memberSnapshot.data() as OrganizationMember;

                const hasAccess =
                memberData.active === true &&
                memberData.banned !== true &&
                ['Administrator', 'Moderator'].includes(memberData.role);

                setMember(memberData);
                setAuthorized(hasAccess);

            } catch (error) {
                console.error('Error checking moderator access:', error);
                setMember(null);
                setAuthorized(false);

            } finally {
                setCheckingAccess(false);
            }
        }
        checkAccess();
    }, [user, organizationId, loading]);

    useEffect(() => {
        if (!organizationId || !authorized) return

        const reportsRef = collection(
            db,
            'organizations',
            organizationId,
            'reports'
        )

        const reportsQuery = query(
            reportsRef,
            where('status', '==', 'Pending'),
            orderBy('reported_at', 'desc')
        )

        const unsubscribe = onSnapshot(
            reportsQuery,
            (snapshot) => {
                const reportList = snapshot.docs.map((reportDoc) => ({
                    id: reportDoc.id,
                    ...reportDoc.data()
                })) as Report[]

                setReports(reportList)
                setReportsLoading(false)
                setReportsError('')
            },
            (error) => {
                console.error('Error retrieving reports:', error)
                setReportsError('Unable to load pending reports.')
                setReportsLoading(false)
            }
        )

        return () => unsubscribe()
    }, [organizationId, authorized])

    useEffect(() => {
        if (!organizationId || !authorized) return;

        const reportsRef = collection(
            db,
            'organizations',
            organizationId,
            'reports'
        );

        const historyQuery = query(
            reportsRef,
            where('status', '==', 'Resolved'),
            orderBy('reviewed_at', 'desc')
        );

        const unsubscribe = onSnapshot(
            historyQuery,
            (snapshot) => {
                const historyList = snapshot.docs.map((reportDoc) => ({
                    id: reportDoc.id,
                    ...reportDoc.data()
                })) as Report[];

                setResolvedReports(historyList);
                setHistoryLoading(false);
                setHistoryError('');
            },
            (error) => {
                console.error('Error retrieving moderation history:', error);
                setHistoryError('Unable to load moderation history.');
                setHistoryLoading(false);
            }
        );

        return () => unsubscribe();
    }, [organizationId, authorized]);
    // when the page is opened from a notification, open that report once
    // after the report lists have loaded
    useEffect(() => {
        if (!linkedReportId || !authorized) return;
        if (reportsLoading || historyLoading) return;
        if (openedLinkedReportId.current === linkedReportId) return;

        const pendingReport = reports.find(
            (report) => report.id === linkedReportId
        );
        const resolvedReport = resolvedReports.find(
            (report) => report.id === linkedReportId
        );
        if (!pendingReport && !resolvedReport) return;
        openedLinkedReportId.current = linkedReportId;

        async function openLinkedReport() {
            if (pendingReport) {
                await viewReport(pendingReport);
            } else if (resolvedReport) {
                viewResolvedReport(resolvedReport);
            }
        }
        void openLinkedReport();
        // viewReport and viewResolvedReport are recreated on every render,
        // the ref above already makes sure this only runs once per report
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        linkedReportId,
        authorized,
        reportsLoading,
        historyLoading,
        reports,
        resolvedReports
    ]);

    // the linked report is in neither list, for example because it was removed
    const linkedReportMissing =
        Boolean(linkedReportId) &&
        !selectedReport &&
        !reportsLoading &&
        !historyLoading &&
        !reportsError &&
        !historyError &&
        !reports.some((report) => report.id === linkedReportId) &&
        !resolvedReports.some((report) => report.id === linkedReportId);

    if (!organizationId) {
        return <div>Organization not found.</div>;
    }

    if (loading || checkingAccess) {
        return <div>Checking access...</div>;
    }

    if (!authorized || !member || !user) {
        return <div>You are not authorized to access this page.</div>;
    }

    return (
        <OrgLayout
            title="Moderation Dashboard"
            description="Review reports and manage moderation activities."
            role={member.role}
        >
                        {linkedReportMissing && (
                <p role="alert" className="notice-error mb-5">
                    The report from your notification could not be found.
                    It may have been removed.
                </p>
            )}
            {/* Statistics */}
            <Stats
                items={[
                    {
                        label: 'Pending reports',
                        value: reports.length
                    },
                    {
                        label: 'Resolved reports',
                        value: resolvedReports.length
                    }
                ]}
            />

            {/* Moderation tables */}
                {/* Reports table */}
                <Card className="app-panel">
                    <div className="app-section-title">
                        <h2>Pending Reports</h2>
                    </div>

                    <div className="app-table-wrap">
                        {reportsLoading ? (
                            <p>Loading pending reports...</p>
                        ) : reportsError ? (
                            <p className="text-red-600">{reportsError}</p>
                        ) : reports.length === 0 ? (
                            <p className="text-muted-foreground">
                                There are currently no pending reports.
                            </p>
                        ) : (
                            <table className="app-table">
                                <thead>
                                <tr>
                                    <th className="p-3">Report ID</th>
                                    <th className="p-3">Reason</th>
                                    <th className="p-3">Reported by</th>
                                    <th className="p-3">Date reported</th>
                                    <th className="p-3">Status</th>
                                </tr>
                                </thead>

                                <tbody>
                                {reports.map((report) => (
                                    <tr
                                        key={report.id}
                                        onClick={() => viewReport(report)}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault()
                                                viewReport(report)
                                            }
                                        }}
                                        tabIndex={0}
                                        role="button"
                                        className="cursor-pointer transition-colors hover:bg-gray-100 focus:bg-gray-100"
                                    >
                                        <td className="p-3">{report.id}</td>
                                        <td className="p-3">{report.reason}</td>
                                        <td className="p-3">{`${report.reporter_first_name} ${report.reporter_last_name}`.trim() || 'Unknown user'}</td>
                                        <td className="p-3">
                                            {report.reported_at?.toDate().toLocaleString() ?? '—'}
                                        </td>
                                        <td className="p-3">{report.status}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </Card>
            {/* Moderation history */}
            <Card className="app-panel">
                <div className="app-section-title">
                    <h2>Moderation History</h2>
                </div>

                <div className="app-table-wrap">
                    {historyLoading ? (
                        <p>Loading moderation history...</p>
                    ) : historyError ? (
                        <p className="text-red-600">{historyError}</p>
                    ) : resolvedReports.length === 0 ? (
                        <p className="text-muted-foreground">
                            No reports have been resolved yet.
                        </p>
                    ) : (
                        <table className="app-table">
                            <thead>
                            <tr>
                                <th className="p-3">Report ID</th>
                                <th className="p-3">Reason</th>
                                <th className="p-3">Action Taken</th>
                                <th className="p-3">Reviewed By</th>
                                <th className="p-3">Date Reviewed</th>
                            </tr>
                            </thead>

                            <tbody>
                            {resolvedReports.map((report) => (
                                <tr
                                    key={report.id}
                                    onClick={() => viewResolvedReport(report)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            viewResolvedReport(report);
                                        }
                                    }}
                                    tabIndex={0}
                                    role="button"
                                    className="cursor-pointer transition-colors hover:bg-gray-100/60 focus:bg-gray-100/60"
                                >
                                    <td className="p-3">{report.id}</td>
                                    <td className="p-3">{report.reason}</td>
                                    <td className="p-3">
                                        {report.action_taken ?? '—'}
                                    </td>
                                    <td className="p-3">
                                        {`${report.reviewer_first_name ?? ''} ${report.reviewer_last_name ?? ''}`.trim() || 'Unknown moderator'}
                                    </td>
                                    <td className="p-3">
                                        {report.reviewed_at
                                            ?.toDate()
                                            .toLocaleString() ?? '—'}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </Card>
            {selectedReport && (
                <Modal
                    title="Report Details"
                    onClose={() => {
                        setSelectedReport(null)
                        setReportedPost(null)
                        setPostError('')
                    }}
                >
                    <div className="space-y-6">
                        {selectedReport.status === 'Pending' && (
                            <>
                                {/* Report information */}
                                <section>

                                    <div className="space-y-2 text-sm">
                                        <p>
                                            <strong>Status:</strong>{' '}
                                            {selectedReport.status}
                                        </p>
                                    </div>

                                    <div className="mt-4">
                                        <h4 className="mb-2 text-sm font-semibold">
                                            Additional Details
                                        </h4>

                                        <p className="rounded-lg bg-gray-50 p-3 text-sm">
                                            {selectedReport.description || 'No additional details provided.'}
                                        </p>
                                    </div>
                                </section>

                                <hr />
                                {/* Original post information */}
                                <section>
                                    <h3 className="mb-3 font-semibold">
                                        Reported Post
                                    </h3>

                                    {postLoading ? (
                                        <p className="text-sm text-muted-foreground">
                                            Loading post information...
                                        </p>
                                    ) : postError ? (
                                        <p className="text-sm text-red-600">
                                            {postError}
                                        </p>
                                    ) : reportedPost ? (
                                        <div className="space-y-3 text-sm">

                                            <div>
                                                <p className="text-muted-foreground">
                                                    Post Title
                                                </p>
                                                <p className="font-semibold">
                                                    {reportedPost.post_title}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-muted-foreground">
                                                    Description
                                                </p>
                                                <p>
                                                    {reportedPost.post_body}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-muted-foreground">
                                                    Category
                                                </p>
                                                <p>{reportedPost.item_category}</p>
                                            </div>

                                            <div>
                                                <p className="text-muted-foreground">
                                                    Location
                                                </p>
                                                <p>{reportedPost.item_location}</p>
                                            </div>

                                            <div>
                                                <p className="text-muted-foreground">
                                                    Item Type
                                                </p>
                                                <p>{reportedPost.item_type}</p>
                                            </div>

                                            <div>
                                                <p className="text-muted-foreground">
                                                    Posted By
                                                </p>
                                                <p>
                                                    {reportedPost.first_name}{' '}
                                                    {reportedPost.last_name}
                                                </p>
                                            </div>

                                            <p className="text-xs text-muted-foreground">
                                                Post ID: {reportedPost.id}
                                            </p>
                                        </div>
                                    ) : null}
                                </section>
                            </>
                        )}

                        <hr/>

                        <section className="space-y-4">
                            <h3 className="text-lg font-semibold">
                                {selectedReport.status === 'Resolved'
                                    ? 'Moderation Record'
                                    : 'Moderator Decision'}
                            </h3>
                            {selectedReport.status === 'Resolved' ? (
                                <div className="space-y-4 text-sm">
                                    <section className="space-y-3">
                                        <div>
                                            <p className="text-muted-foreground">Report ID</p>
                                            <p className="font-mono break-all">
                                                {selectedReport.id}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-muted-foreground">Date Reported</p>
                                            <p>
                                                {selectedReport.reported_at?.toDate().toLocaleString() ?? '—'}
                                            </p>
                                        </div>
                                    </section>

                                    <div>
                                        <p className="text-muted-foreground">Action Taken</p>
                                        <p className="font-semibold">
                                            {selectedReport.action_taken ?? '—'}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-muted-foreground">Reviewed By</p>
                                        <p>{`${selectedReport.reviewer_first_name ?? ''} ${selectedReport.reviewer_last_name ?? ''}`.trim() || 'Unknown moderator' }</p>
                                    </div>

                                    <div>
                                        <p className="text-muted-foreground">Date Reviewed</p>
                                        <p>
                                            {selectedReport.reviewed_at
                                                ?.toDate()
                                                .toLocaleString() ?? '—'}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-muted-foreground">
                                            Moderator Explanation
                                        </p>
                                        
                                        <p className="flex items-center px-4 bg-card border border-border rounded-[7px] h-10">
                                            {selectedReport.moderator_reason ||
                                                'No explanation provided.'}
                                        </p>
                                    </div>

                                </div>
                            ) : (
                                <>
                                    <div>
                                        <label
                                            htmlFor="moderator-reason"
                                            className="block text-sm font-medium mb-2"
                                        >
                                            Reason for action
                                        </label>

                                        <textarea
                                            id="moderator-reason"
                                            value={moderatorReason}
                                            onChange={(event) => setModeratorReason(event.target.value)}
                                            placeholder="Explain why you are taking this action..."
                                            maxLength={1000}
                                            rows={4}
                                            className="w-full rounded-lg border border-gray-300 p-3"
                                        />
                                    </div>

                                    {actionError && (
                                        <p className="text-sm text-red-600">
                                            {actionError}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap justify-end gap-3">
                                        <button
                                            type="button"
                                            disabled={actionBusy}
                                            onClick={() => handleReportAction('No action')}
                                            className="rounded-lg border border-gray-300 px-4 py-2"
                                        >
                                            Resolve — No Action
                                        </button>

                                        <button
                                            type="button"
                                            disabled={actionBusy}
                                            onClick={() => handleReportAction('Post deleted')}
                                            className="rounded-lg bg-red-600 px-4 py-2 text-white"
                                        >
                                            {actionBusy ? 'Processing...' : 'Delete Post'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </section>
                    </div>
                </Modal>
            )}
        </OrgLayout>
    )
}