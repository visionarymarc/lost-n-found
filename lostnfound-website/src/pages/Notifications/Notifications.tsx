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

export default function Notifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] =
    useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    let active = true

    createNotificationService(db, user.uid)
      .listNotifications()
      .then((items) => {
        if (active) setNotifications(items)
      })
      .catch(() => {
        if (active)
          setError('Could not load notifications.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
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
          item.id === notification.id ?
            {...item, read: true} :
            item,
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
          <p className="eyebrow mb-2">
            GOOD THINGS, RIGHT ON TIME
          </p>
          <h1>Notifications</h1>
          <p>
            Possible matches and community updates.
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
            title="You're all caught up"
            description="Possible matches and community notifications will appear here."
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
            {notifications.map((notification) => (
              <article
                key={notification.id}
                className={`surface p-5 ${
                  notification.read ?
                    '' :
                    'border-l-4 border-l-accent'
                }`}
              >
                <div className="flex items-start gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                    <Icon name="bell" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg text-primary">
                        {notification.type === 'marketplace_eligible' ? 'Your found post is eligible for Marketplace' : 'Possible match found'}
                      </h2>

                      {!notification.read && (
                        <span className="member-chip">
                          New
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {notification.type === 'marketplace_eligible' ? `The 90-day holding period for “${notification.post_title}” has ended. If it is still unclaimed, you can choose to sell or donate it.` : `We found a possible match for your post: ${notification.matched_post_title}.`}
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      {notification.type === 'possible_match' ? `Match score: ${notification.match_score}/100` : 'Nothing is transferred automatically.'}
                    </p>

                    {notification.created_at && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {notification.created_at
                          .toDate()
                          .toLocaleString()}
                      </p>
                    )}

                    <Link
                      to={notification.type === 'marketplace_eligible' ? `/marketplace/new/${notification.organization_id}/${notification.post_id}` : `/items/${notification.organization_id}/${notification.matched_post_id}`}
                      onClick={() => {
                        void openNotification(
                          notification,
                        )
                      }}
                      className="button-secondary mt-4"
                    >
                      {notification.type === 'marketplace_eligible' ? 'Review marketplace options' : 'View possible match'}
                      <Icon
                        name="arrow"
                        className="size-4"
                      />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
    </AppShell>
  )
}