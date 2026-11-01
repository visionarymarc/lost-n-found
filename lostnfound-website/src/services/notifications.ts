import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore'

export interface MatchNotification {
  id: string
  type: 'possible_match'
  organization_id: string
  match_id: string
  post_id: string
  matched_post_id: string
  matched_post_title: string
  match_score: number
  read: boolean
  created_at: Timestamp | null
}

export interface MarketplaceNotification {
  id: string
  type: 'marketplace_eligible'
  organization_id: string
  post_id: string
  post_title: string
  read: boolean
  created_at: Timestamp | null
}
export type AppNotification = MatchNotification | MarketplaceNotification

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