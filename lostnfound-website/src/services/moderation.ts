import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase/config'

export type ModerationAction = 'No action' | 'Post deleted'

interface ResolveModerationReportRequest {
  organizationId: string
  reportId: string
  action: ModerationAction
  reason: string
}

interface ResolveModerationReportResponse {
  success: boolean
  alreadyResolved: boolean
}

const resolveReportCallable = httpsCallable<
  ResolveModerationReportRequest,
  ResolveModerationReportResponse
>(functions, 'resolveModerationReport')

export async function resolveModerationReport(
  request: ResolveModerationReportRequest,
): Promise<ResolveModerationReportResponse> {
  const result = await resolveReportCallable(request)
  return result.data
}
