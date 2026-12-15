
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'
import { useAuth } from '../../context/auth'
import { db } from '../../firebase/config'
import {
  createNotificationService,
  type AppNotification,
} from '../../services/notifications'

function notificationTitle(notification: AppNotification) {
  switch (notification.type) {
    case 'marketplace_interest':
      return 'An item you’re interested in is now available'
    case 'marketplace_eligible':
      return 'Your found post is eligible for Marketplace'

    case 'moderation_report':
      return notification.report_kind === 'user'
        ? 'User report needs review'
        : 'Reported content needs review'

    case 'moderation_high_value':
      return 'High-value item needs review'

    case 'post_removed':
      return 'Your post has been removed'

    case 'user_suspended':
      return 'Your membership has been temporarily suspended'

    case 'role_changed':
      return 'Organization role updated'

    default:
      return 'Possible match found'
  }
}

function notificationDescription(notification: AppNotification) {
  switch (notification.type) {
    case 'marketplace_interest':
      return `“${notification.post_title}” has been added to your community marketplace.`
    case 'marketplace_eligible':
      return `The 90-day holding period for “${notification.post_title}” has ended. If it is still unclaimed, you can choose to sell or donate it.`

    case 'moderation_report':
      return `A new policy report was submitted: ${notification.report_title}.`

    case 'moderation_high_value':
      return `“${notification.post_title}” was marked for high-value review.`

    case 'post_removed':
      return `Your post "${notification.post_title}" was removed by your organization's moderation team.`

    case 'user_suspended':
      return `Your organization membership has been suspended for ${notification.duration_hours} ${
        notification.duration_hours === 1 ? 'hour' : 'hours'
      }. Reason: ${notification.reason}`

    case 'role_changed':
      return `Your role in ${notification.organization_name} has been changed to ${notification.new_role}.`

    default:
      return `We found a possible match for your post: ${notification.matched_post_title}.`
  }
}

function notificationMeta(notification: AppNotification) {
  switch (notification.type) {
    case 'marketplace_interest':
      return 'Marketplace interest alert'
    case 'marketplace_eligible':
      return 'Nothing is transferred automatically.'

    case 'moderation_report':
      return notification.report_kind === 'user'
        ? 'Reported user requires moderator review.'
        : notification.report_kind === 'post'
          ? 'Reported post requires moderator review.'
          : 'Reported content requires moderator review.'

    case 'moderation_high_value':
      return 'Review the item before taking moderation action.'

    case 'post_removed':
      return `Reason: ${notification.reason}`

    case 'user_suspended':
      return `Suspension ends: ${notification.suspended_until.toDate().toLocaleString()}`
    
    case 'role_changed':
      return 'Your organization permissions may have changed.'

    default:
      return `Match score: ${notification.match_score}/100`
  }
}

function notificationLink(notification: AppNotification) {
  switch (notification.type) {
    case 'marketplace_interest':
      return `/marketplace/${encodeURIComponent(notification.organization_id)}/${encodeURIComponent(notification.listing_id)}`
    case 'marketplace_eligible':
      return `/marketplace/new/${notification.organization_id}/${notification.post_id}`

    case 'moderation_report':
      return notification.report_id
        ? `/organizations/${notification.organization_id}/moderate?reportId=${encodeURIComponent(notification.report_id)}`
        : null

    case 'moderation_high_value':
      return `/items/${notification.organization_id}/${notification.post_id}`

    case 'post_removed':
    case 'user_suspended':
      return null

    case 'role_changed':
      return null

    default:
      return `/items/${notification.organization_id}/${notification.matched_post_id}`
  }
}

function notificationAction(notification: AppNotification) {
  switch (notification.type) {
    case 'marketplace_interest':
      return 'View marketplace listing'
    case 'marketplace_eligible':
      return 'Review marketplace options'

    case 'moderation_report':
      return notification.report_id
        ? 'Review report'
        : 'Mark as read'

    case 'moderation_high_value':
      return 'Review item'

    case 'post_removed':
    case 'user_suspended':
      return 'Mark as read'

    case 'role_changed':
      return 'Mark as read'

    default:
      return 'View possible match'
  }
}

export default function Notifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] =
    useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
  if (!user) {
    setNotifications([])
    setLoading(false)
    return
  }

  setLoading(true)
  setError('')

  const unsubscribe = createNotificationService(
    db,
    user.uid,
  ).subscribeToNotifications(
    (items) => {
      setNotifications(items)
      setLoading(false)
    },
    () => {
      setError('Could not load notifications.')
      setLoading(false)
    },
  )

  return unsubscribe
}, [user])

  async function openNotification(
    notification: AppNotification,
  ) {
    if (!user || notification.read) return

    try {
      await createNotificationService(
        db,
        user.uid,
      ).markRead(notification.id)

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, read: true }
            : item,
        ),
      )
    } catch {
      setError('Could not update notification.')
    }
  }

  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <h1>Notifications</h1>
          <p>
            Possible matches, moderator alerts, and community updates.
          </p>
        </div>

        <span className="member-chip">
          <Icon name="bell" className="size-4" />
          Notifications
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="notice-error mb-5"
        >
          {error}
        </p>
      )}

      {loading && (
        <div className="surface p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Loading notifications…
          </p>
        </div>
      )}

      {!loading &&
        notifications.length === 0 && (
          <FeedbackState
            title="No notifications"
            description="Possible matches, moderator alerts, and community notifications will appear here."
            icon="bell"
          >
            <Link
              to="/loggedin"
              className="button-primary"
            >
              Browse your community
              <Icon
                name="arrow"
                className="size-4"
              />
            </Link>
          </FeedbackState>
        )}

      {!loading &&
        notifications.length > 0 && (
          <div className="space-y-3">
            {notifications.map((notification) => {
              const destination = notificationLink(notification)

              return (
                <article
                  key={notification.id}
                  className={`surface p-5 ${
                    notification.read
                      ? ''
                      : 'border-l-4 border-l-accent'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                      <Icon
                        name={
                          notification.type.startsWith('moderation_') ||
                              notification.type === 'post_removed' ||
                              notification.type === 'user_suspended' ||
                              notification.type === 'role_changed'                           
                              ? 'shield'
                              : 'bell'
                        }                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg text-primary">
                          {notificationTitle(notification)}
                        </h2>

                        {!notification.read && (
                          <span className="member-chip">
                            New
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {notificationDescription(notification)}
                      </p>

                      <p className="mt-2 text-xs text-muted-foreground">
                        {notificationMeta(notification)}
                      </p>

                      {notification.created_at && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {notification.created_at
                            .toDate()
                            .toLocaleString()}
                        </p>
                      )}

                      {destination ? (
                        <Link
                          to={destination}
                          onClick={() => {
                            void openNotification(notification)
                          }}
                          className="button-secondary mt-4"
                        >
                          {notificationAction(notification)}
                          <Icon
                            name="arrow"
                            className="size-4"
                          />
                        </Link>
                      ) : (
                       <button
                            type="button"
                            onClick={() => {
                              void openNotification(notification)
                            }}
                            disabled={notification.read}
                            className="button-secondary mt-4"
                          >
                            {notification.read
                              ? 'Read'
                              : notificationAction(notification)}
                            <Icon
                              name="check"
                              className="size-4"
                            />
                          </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
    </AppShell>
  )
}
