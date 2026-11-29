
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import {
  createMessageService,
  type ChatMessage,
  type Conversation,
} from '../../services/messages'
import AppShell from '../../components/AppShell'
import Icon from '../../components/Icon'
import MemberIdentity from '../../components/MemberIdentity'
import FeedbackState from '../../components/FeedbackState'

function ConversationThread({ conversationId }: { conversationId: string }) {
  const { user } = useAuth()
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [sendError, setSendError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [version, setVersion] = useState(0)
  const [pageSize, setPageSize] = useState(50)
  const [hasMore, setHasMore] = useState(false)
  const inFlight = useRef(false)
  const messageId = useRef(crypto.randomUUID())
  const bottom = useRef<HTMLDivElement>(null)
  const latest = useRef('')

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [currentTime, setCurrentTime] = useState(Date.now())

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now())
    }, 1000)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    let alive = true
    let unsubscribeMessages: (() => void) | undefined

    const unsubscribe = onSnapshot(
      doc(db, 'user_messages', conversationId),
      (snapshot) => {
        if (!snapshot.exists()) {
          setLoadError('This conversation could not be found.')
          setLoading(false)
          return
        }

        setConversation({ ...snapshot.data(), id: snapshot.id } as Conversation)

        unsubscribeMessages?.()
        unsubscribeMessages = onSnapshot(
          query(
            collection(db, 'user_messages', conversationId, 'messages'),
            orderBy('sent_at', 'desc'),
            limit(pageSize),
          ),
          (messagesSnapshot) => {
            if (!alive) return

            const next = messagesSnapshot.docs
              .map(
                (document) =>
                  ({ ...document.data(), id: document.id }) as ChatMessage,
              )
              .reverse()

            setMessages(next)
            setHasMore(messagesSnapshot.size === pageSize)
            setLoading(false)
            setLoadError('')
          },
          () => {
            if (alive) {
              setLoadError(
                'Messages could not be loaded. Check your connection and try again.',
              )
              setLoading(false)
            }
          },
        )
      },
      () => {
        setLoadError(
          'This chat is unavailable. Check your connection and that you are signed in to the right account.',
        )
        setLoading(false)
      },
    )

    return () => {
      alive = false
      unsubscribe()
      unsubscribeMessages?.()
    }
  }, [conversationId, pageSize, version])

  useEffect(() => {
    const last = messages.at(-1)?.id

    if (last && latest.current !== last) {
      latest.current = last
      bottom.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [messages])

  async function send(event: FormEvent) {
    event.preventDefault()

    if (!user || !draft.trim() || inFlight.current) return

    inFlight.current = true
    setSending(true)
    setSendError('')

    try {
      if (editingMessageId) {
        await createMessageService(db, user.uid).editMessage(
          conversationId,
          editingMessageId,
          draft
        )

        setEditingMessageId(null)
        setDraft('')
      } else {
        await createMessageService(db, user.uid).sendMessage(
          conversationId,
          draft,
          messageId.current
        )

        setDraft('')
        messageId.current = crypto.randomUUID()
      }
    } catch {
      setSendError(
        editingMessageId
          ? 'Your message could not be edited. Please try again.'
          : 'Your message could not be confirmed. Your draft is kept below; retry to confirm delivery without sending a duplicate.'
      )
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  async function editMessage(message: ChatMessage) {
    if (!user || !editingMessageId || savingEdit) return

    setSavingEdit(true)
    setSendError('')

    try {
      await createMessageService(db, user.uid).editMessage(
        conversationId,
        message.id,
        editDraft
      )

      setEditingMessageId(null)
      setEditDraft('')
    } catch {
      setSendError(
        'Your message could not be edited. Please try again.'
      )
    } finally {
      setSavingEdit(false)
    }
  }

  const isMessenger = conversation?.messenger_id === user?.uid

  const otherId = conversation
    ? isMessenger
      ? conversation.poster_id
      : conversation.messenger_id
    : undefined

  const otherIdentity = conversation
    ? isMessenger
      ? {
        firstName: conversation.poster_first_name,
        lastName: conversation.poster_last_name,
        profilePicture: conversation.poster_profile_picture,
      }
      : {
        firstName: conversation.messenger_first_name,
        lastName: conversation.messenger_last_name,
        profilePicture: conversation.messenger_profile_picture,
      }
    : undefined

  return (
    <div className="chat-thread">
      <div className="chat-thread-header">
        <Link
          to="/messages"
          aria-label="Back to conversations"
          className="icon-button md:hidden"
        >
          <Icon name="arrowLeft" />
        </Link>

        {otherId && otherIdentity ? (
          <MemberIdentity
            uid={otherId}
            firstName={otherIdentity.firstName}
            lastName={otherIdentity.lastName}
            profilePicture={otherIdentity.profilePicture}
            subtitle="Private conversation"
          />
        ) : (
          <span className="text-sm text-muted-foreground">
            Loading conversation…
          </span>
        )}
      </div>

      {conversation?.post_id && (
        <Link
          to={conversation.marketplace_listing_id ? `/marketplace/${encodeURIComponent(conversation.organization_id ?? '')}/${encodeURIComponent(conversation.marketplace_listing_id)}` : `/items/${encodeURIComponent(conversation.organization_id ?? '')}/${encodeURIComponent(conversation.post_id)}`}
          className="chat-item-context"
        >
          <span className="rounded-lg bg-card p-2">
            <Icon name="bag" className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="eyebrow block text-[9px]">
              You're chatting about
            </span>
            <span className="mt-1 block truncate text-sm font-semibold">
              {conversation.post_title}
            </span>
          </span>
          <Icon name="chevron" className="ml-auto size-4" />
        </Link>
      )}

      <div
        className="chat-message-area"
        role="log"
        aria-label="Messages"
        aria-live="polite"
        aria-relevant="additions text"
      >
        {loading && (
          <p
            role="status"
            className="py-8 text-center text-sm text-muted-foreground"
          >
            Loading your conversation…
          </p>
        )}

        {loadError ? (
          <FeedbackState
            error
            title="We couldn't open this chat"
            description={loadError}
            icon="chat"
          >
            <button
              className="button-secondary"
              onClick={() => {
                setLoading(true)
                setLoadError('')
                setVersion((value) => value + 1)
              }}
            >
              Try again
            </button>
          </FeedbackState>
        ) : (
          <>
            {hasMore && (
              <button
                onClick={() => setPageSize((value) => value + 50)}
                className="mx-auto mb-6 block text-xs font-semibold text-primary"
              >
                Load earlier messages
              </button>
            )}

            {!loading && messages.length === 0 && (
              <div className="px-4 py-12 text-center">
                <span className="empty-icon">
                  <Icon name="chat" className="size-7" />
                </span>
                <h3 className="text-2xl text-primary">
                  A hello can bring it home.
                </h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-muted-foreground">
                  Introduce yourself and share a detail that helps identify the
                  item.
                </p>
              </div>
            )}

            {messages.map((message, index) => {
              const own = message.sender_id === user?.uid

              const sentAt = message.sent_at?.toMillis()

              const canEdit =
                own &&
                sentAt !== undefined &&
                currentTime - sentAt < 2 * 60 * 1000 &&
                currentTime >= sentAt

              const date = message.sent_at
                ?.toDate()
                .toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })

              const previousDate = messages[index - 1]?.sent_at
                ?.toDate()
                .toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })

              return (
                <div key={message.id}>
                  {date && date !== previousDate && (
                    <p className="chat-date">{date}</p>
                  )}

                  <div className={`message-row ${own ? 'message-own' : ''}`}>
                    <div className="message-bubble">
                      <p className="whitespace-pre-wrap wrap-break-word text-sm leading-6">
                        {message.text}
                      </p>

                      <div className="mt-1.5 flex items-center justify-between gap-3">
                        <p className="text-[10px] opacity-65">
                          {own ? 'You · ' : ''}
                          {message.sent_at
                            ?.toDate()
                            .toLocaleTimeString(undefined, {
                              hour: 'numeric',
                              minute: '2-digit',
                            }) ?? 'Sending…'}
                          {message.edited && ' · Edited'}
                        </p>

                        {canEdit && (
                          <button
                            type="button"
                            className="text-[10px] font-semibold underline"
                            onClick={() => {
                              setEditingMessageId(message.id)
                              setDraft(message.text)
                              setSendError('')
                            }}
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}

            <div ref={bottom} />
          </>
        )}
      </div>

      <div className="chat-composer">
        <p className="mb-3 flex items-center gap-1.5 text-[10px] leading-5 text-muted-foreground">
          <Icon name="shield" className="size-3.5" />
          Keep personal details private. Arrange returns in a public place.
        </p>

        {sendError && (
          <p role="alert" className="notice-error mb-3">
            {sendError}
          </p>
        )}

        {editingMessageId && (
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-primary">
              Editing message
            </p>

            <button
              type="button"
              className="text-xs text-muted-foreground underline"
              onClick={() => {
                setEditingMessageId(null)
                setDraft('')
                setSendError('')
              }}
            >
              Cancel
            </button>
          </div>
        )}

        <form onSubmit={send} className="flex items-end gap-3">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Your message</span>
            <textarea
              rows={2}
              maxLength={5000}
              value={draft}
              disabled={sending || savingEdit || loading || !!loadError}
              onChange={(event) => {
                setDraft(event.target.value)
                setSendError('')
                if (!editingMessageId) {
                  messageId.current = crypto.randomUUID()
                }
              }}
              className="form-input mt-0! resize-none"
              placeholder={
                editingMessageId
                  ? 'Edit your message…'
                  : 'Write a little hello…'
              }
            />
          </label>

          <button
            type="submit"
            disabled={
              sending ||
              savingEdit ||
              loading ||
              !!loadError ||
              !draft.trim()
            }
            className="button-primary px-4!"
            aria-label={
              editingMessageId ? 'Save edited message' : 'Send message'
            }
          >
            <Icon
              name={editingMessageId ? 'check' : 'send'}
              className="size-5"
            />
          </button>
        </form>

        <p className="mt-2 text-right text-[10px] text-muted-foreground">
          {draft.length}/5,000
        </p>
      </div>
    </div>
  )
}

export default function Messages() {
  const { user } = useAuth()
  const { conversationId } = useParams()

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [version, setVersion] = useState(0)
  const [pageSize, setPageSize] = useState(30)
  const [hasMore, setHasMore] = useState(false)

  useEffect(() => {
    if (!user) return

    const batches: Conversation[][] = [[], []]
    const loaded = [false, false]
    const failed = [false, false]

    const unsubscribes = ['messenger_id', 'poster_id'].map((field, index) =>
      onSnapshot(
        query(
          collection(db, 'user_messages'),
          where(field, '==', user.uid),
          orderBy('last_updated_at', 'desc'),
          limit(pageSize),
        ),
        (snapshot) => {
          batches[index] = snapshot.docs.map(
            (document) =>
              ({ ...document.data(), id: document.id }) as Conversation,
          )

          loaded[index] = true
          failed[index] = false

          setConversations(
            [
              ...new Map(
                batches
                  .flat()
                  .map((conversation) => [conversation.id, conversation]),
              ).values(),
            ].sort(
              (a, b) =>
                (b.last_updated_at?.toMillis() ??
                  b.created_at?.toMillis() ??
                  0) -
                (a.last_updated_at?.toMillis() ??
                  a.created_at?.toMillis() ??
                  0),
            )
          )

          setHasMore(batches.some((batch) => batch.length === pageSize))
          setLoading(!loaded.every(Boolean))

          setError(
            failed.some(Boolean)
              ? 'Some conversations could not be loaded. Please retry.'
              : '',
          )
        },
        () => {
          failed[index] = true
          loaded[index] = true

          setError(
            'Your conversations could not be loaded. Check your connection and try again.',
          )
          setLoading(false)
        },
      ),
    )

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
  }, [user, version, pageSize])

  const filtered = conversations.filter((conversation) =>
    (conversation.post_title || 'Direct conversation')
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )

  return (
    <AppShell>
      <div className={`page-heading ${conversationId ? 'hidden md:flex' : ''}`}>
        <div>
          <p className="eyebrow mb-2">Good connections start here</p>
          <h1>Chats</h1>
          <p>A conversation today. A happy reunion tomorrow.</p>
        </div>

        <Link to="/loggedin" className="button-primary">
          <Icon name="plus" className="size-4" />
          Find an item to chat about
        </Link>
      </div>

      <section
        className={`messenger ${conversationId ? 'messenger-active' : ''}`}
        aria-label="Your inbox"
      >
        <aside
          className={`conversation-list ${conversationId ? 'hidden md:flex' : 'flex'}`}
        >
          <div className="border-b border-border p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl text-primary">Inbox</h2>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-primary">
                {conversations.length}
                {hasMore ? '+' : ''}
              </span>
            </div>

            <label className="search-field h-10!">
              <Icon name="search" className="size-4" />
              <input
                type="search"
                aria-label="Search conversations by item"
                placeholder="Search item conversations"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {loading && (
              <p role="status" className="p-6 text-sm text-muted-foreground">
                Loading your inbox…
              </p>
            )}

            {error && (
              <div role="alert" className="notice-error m-3">
                {error}
                <button
                  onClick={() => {
                    setError('')
                    setLoading(true)
                    setVersion((value) => value + 1)
                  }}
                  className="mt-2 block font-bold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && filtered.length === 0 && (
              <div className="p-6 text-center">
                <Icon
                  name="chat"
                  className="mx-auto mb-3 size-8 text-primary/40"
                />
                <p className="text-sm font-semibold">
                  {search ? 'No matching conversations' : 'A little quiet here'}
                </p>
                <p className="mt-3 text-xs leading-6 text-muted-foreground">
                  {search
                    ? 'Try another item name.'
                    : 'Open an item and choose “Message about this item” to start a conversation.'}
                </p>

                {!search && (
                  <Link
                    to="/loggedin"
                    className="mt-5 inline-block text-xs font-bold text-primary"
                  >
                    Browse items →
                  </Link>
                )}
              </div>
            )}

            {filtered.map((conversation) => {
              const isMessenger = conversation.messenger_id === user?.uid

              const otherId = isMessenger
                ? conversation.poster_id
                : conversation.messenger_id

              const otherIdentity = isMessenger
                ? {
                  firstName: conversation.poster_first_name,
                  lastName: conversation.poster_last_name,
                  profilePicture: conversation.poster_profile_picture,
                }
                : {
                  firstName: conversation.messenger_first_name,
                  lastName: conversation.messenger_last_name,
                  profilePicture: conversation.messenger_profile_picture,
                }

              return (
                <Link
                  key={conversation.id}
                  to={`/messages/${conversation.id}`}
                  aria-current={
                    conversationId === conversation.id ? 'page' : undefined
                  }
                  className={`conversation-link ${conversationId === conversation.id ? 'selected' : ''}`}
                >
                  <MemberIdentity
                    uid={otherId}
                    firstName={otherIdentity.firstName}
                    lastName={otherIdentity.lastName}
                    profilePicture={otherIdentity.profilePicture}
                  />

                  <p className="mt-3 truncate text-xs text-muted-foreground font-bold">
                    {conversation.post_title || 'Direct conversation'}
                  </p>
                  <p className="mt-3 truncate text-xs text-muted-foreground">
                    {conversation.last_updated_at?.toDate().toLocaleDateString(
                      undefined,
                      {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      },
                    ) ?? ''}
                  </p>
                </Link>
              )
            })}

            {hasMore && (
              <button
                onClick={() => setPageSize((value) => value + 30)}
                className="mx-auto my-4 block text-xs font-bold text-primary"
              >
                Load older conversations
              </button>
            )}
          </div>
        </aside>

        <div
          className={`min-w-0 flex-1 ${conversationId ? 'flex' : 'hidden md:flex'}`}
        >
          {conversationId ? (
            <ConversationThread
              key={conversationId}
              conversationId={conversationId}
            />
          ) : (
            <div className="grid w-full place-items-center bg-background/50">
              <FeedbackState
                title="Every reunion starts with a hello."
                description="Choose a conversation, or find an item in your community and send its author a message."
                icon="chat"
              >
                <Link to="/loggedin" className="button-primary">
                  Explore your community
                  <Icon name="arrow" className="size-4" />
                </Link>
              </FeedbackState>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  )
}
