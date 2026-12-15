import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore'

interface NotificationBase {
  id: string
  organization_id: string
  read: boolean
  created_at: Timestamp | null
}

export interface MatchNotification extends NotificationBase {
  type: 'possible_match'
  match_id: string
  post_id: string
  matched_post_id: string
  matched_post_title: string
  match_score: number
}

export interface MarketplaceNotification extends NotificationBase {
  type: 'marketplace_eligible'
  post_id: string
  post_title: string
}

export interface ModerationReportNotification extends NotificationBase {
  type: 'moderation_report'
  report_id: string
  report_title: string
  report_kind: 'post' | 'user' | 'content'
  target_id: string | null
  reported_post_id: string | null
  reported_user_id: string | null
}

export interface ModerationHighValueNotification extends NotificationBase {
  type: 'moderation_high_value'
  post_id: string
  post_title: string
}

export interface MarketplaceInterestNotification extends NotificationBase {
  type: 'marketplace_interest'
  post_id: string
  listing_id: string
  post_title: string
}

export interface PostRemovedNotification extends NotificationBase {
  type: 'post_removed'
  report_id: string
  post_id: string
  post_title: string
  reason: string
}

export interface UserSuspendedNotification extends NotificationBase {
  type: 'user_suspended'
  suspension_id: string
  reason: string
  duration_hours: number
  suspended_until: Timestamp
}

export interface RoleChangedNotification extends NotificationBase {
  type: 'role_changed'
  organization_name: string
  new_role: string
}

export type AppNotification =
  | MarketplaceInterestNotification
  | MatchNotification
  | MarketplaceNotification
  | ModerationReportNotification
  | ModerationHighValueNotification
  | PostRemovedNotification
  | UserSuspendedNotification
  | RoleChangedNotification

export function createNotificationService(
  db: Firestore,
  userId: string,
) {
  if (!userId || userId.includes('/'))
    throw new Error('Sign in to view notifications.')

  const notifications = collection(
    db,
    'users',
    userId,
    'notifications',
  )

  return {
    async listNotifications(): Promise<AppNotification[]> {
      const snapshot = await getDocs(
        query(
          notifications,
          orderBy('created_at', 'desc'),
          limit(50),
        ),
      )

      return snapshot.docs.map(
        (document) =>
          ({
            ...document.data(),
            id: document.id,
          }) as AppNotification,
      )
    },
subscribeToNotifications(
  callback: (notifications: AppNotification[]) => void,
  onError?: (error: Error) => void,
) {
  const notificationsQuery = query(
    notifications,
    orderBy('created_at', 'desc'),
    limit(50),
  )

  return onSnapshot(
    notificationsQuery,
    (snapshot) => {
      const items = snapshot.docs.map(
        (document) =>
          ({
            ...document.data(),
            id: document.id,
          }) as AppNotification,
      )

      callback(items)
    },
    (error) => {
      onError?.(error)
    },
  )
},    
subscribeToUnreadCount(callback: (count: number) => void) {
  const unreadQuery = query(
    notifications,
    where('read', '==', false),
  )

  return onSnapshot(unreadQuery, (snapshot) => {
    callback(snapshot.size)
  })
},
    async markRead(notificationId: string) {
      if (!notificationId || notificationId.includes('/'))
        throw new Error('Invalid notification.')

      await updateDoc(
        doc(notifications, notificationId),
        {
          read: true,
        },
      )
    },
  }
}
