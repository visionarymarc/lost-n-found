import { Timestamp, type Firestore } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import type { Post } from './posts'

export interface Conversation {
  id: string
  messenger_id: string
  messenger_first_name?: string
  messenger_last_name?: string
  messenger_profile_picture?: string
  poster_id: string
  poster_first_name?: string
  poster_last_name?: string
  poster_profile_picture?: string
  created_at: Timestamp | null
  organization_id?: string
  marketplace_listing_id?: string
  post_id?: string
  post_title?: string
}
export interface ChatMessage {
  id: string
  sender_id: string
  text: string
  sent_at: Timestamp | null
}


type WireConversation = Omit<Conversation, 'created_at'> & { created_at: number | null }
type WireMessage = Omit<ChatMessage, 'sent_at'> & { sent_at: number | null }
async function call<T>(name: string, input: unknown): Promise<T> {
  const { functions } = await import('../firebase/config')
  return (await httpsCallable<unknown, T>(functions, name)(input)).data
}
const decodeConversation = (value: WireConversation): Conversation => ({ ...value, created_at: value.created_at == null ? null : Timestamp.fromMillis(value.created_at) })
const decodeMessage = (value: WireMessage): ChatMessage => ({ ...value, sent_at: value.sent_at == null ? null : Timestamp.fromMillis(value.sent_at) })

// Callable functions cannot provide a Firestore listener. Refresh visible tabs,
// never overlap requests, and ignore responses after navigation/unmount.
function watch<T>(load: (active: () => boolean) => Promise<T>, next: (value: T) => void, error: () => void, interval: number) {
  let active = true
  let busy = false
  let timer: ReturnType<typeof setTimeout> | undefined
  async function refresh() {
    if (!active || busy) return
    clearTimeout(timer)
    if (document.visibilityState === 'hidden') return
    busy = true
    try {
      const result = await load(() => active)
      if (active) next(result)
    } catch {
      if (active) error()
    } finally {
      busy = false
      if (active) timer = setTimeout(refresh, interval)
    }
  }
  void refresh()
  document.addEventListener('visibilitychange', refresh)
  window.addEventListener('chat:changed', refresh)
  return () => {
    active = false
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('chat:changed', refresh)
  }
}

export function createMessageService(db: Firestore, userId: string) {
  void db
  if (!userId) throw new Error('Sign in to use messages.')
  return {
    async startConversation(post: Post): Promise<string> {
      const result = await call<{ conversationId: string }>('createItemChat', { organizationUid: post.organizationId, postId: post.id })
      return result.conversationId
    },
    async sendMessage(conversationId: string, text: string, messageId: string) {
      await call('sendChatMessage', { conversationId, text, messageId })
      window.dispatchEvent(new Event('chat:changed'))
    },
    watchInbox(count: number, next: (value: { conversations: Conversation[]; hasMore: boolean }) => void, error: () => void) {
      return watch(async (active) => {
        const conversations: Conversation[] = []
        let cursor: string | null = null
        do {
          const page: { conversations: WireConversation[]; cursor: string | null } = await call('listConversations', { limit: Math.min(50, count - conversations.length), ...(cursor ? { cursor } : {}) })
          conversations.push(...page.conversations.map(decodeConversation))
          cursor = page.cursor
        } while (active() && cursor && conversations.length < count)
        return { conversations: [...new Map(conversations.map((room) => [room.id, room])).values()], hasMore: !!cursor }
      }, next, error, 15000)
    },
    watchThread(conversationId: string, count: number, next: (value: { conversation: Conversation; messages: ChatMessage[]; hasMore: boolean }) => void, error: () => void) {
      return watch(async (active) => {
        const room = await call<WireConversation>('getConversation', { conversationId })
        const messages: ChatMessage[] = []
        let cursor: string | null = null
        do {
          const page: { messages: WireMessage[]; cursor: string | null } = await call('listChatMessages', { conversationId, limit: Math.min(50, count - messages.length), ...(cursor ? { cursor } : {}) })
          messages.push(...page.messages.map(decodeMessage))
          cursor = page.cursor
        } while (active() && cursor && messages.length < count)
        return { conversation: decodeConversation(room), messages: [...new Map(messages.map((message) => [message.id, message])).values()].reverse(), hasMore: !!cursor }
      }, next, error, 3000)
    },
  }
}
