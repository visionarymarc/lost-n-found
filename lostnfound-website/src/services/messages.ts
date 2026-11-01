import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore'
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

export function createMessageService(db: Firestore, userId: string) {
  if (!userId || userId.includes('/'))
    throw new Error('Sign in to use messages.')
  return {
    async startConversation(post: Post,
      messenger: {
        first_name?: string
        last_name?: string
        profile_picture?: string
      }
    ) {
      if (post.author_id === userId) throw new Error('This is your own post.')
      const key = JSON.stringify([
        post.organizationId,
        post.id,
        ...[userId, post.author_id].sort(),
      ])
      const hash = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(key),
      )
      const conversationId = Array.from(new Uint8Array(hash), (byte) =>
        byte.toString(16).padStart(2, '0'),
      ).join('')
      const ref = doc(db, 'user_messages', conversationId)
      await runTransaction(db, async (transaction) => {
        const existing = await transaction.get(ref)
        if (!existing.exists())
          transaction.set(ref, {
            messenger_id: userId,
            messenger_first_name: messenger.first_name ?? '',
            messenger_last_name: messenger.last_name ?? '',
            messenger_profile_picture: messenger.profile_picture ?? '',
            poster_id: post.author_id,
            poster_first_name: post.first_name ?? '',
            poster_last_name: post.last_name ?? '',
            poster_profile_picture: post.profile_picture ?? '',
            organization_id: post.organizationId,
            post_id: post.id,
            post_title: post.post_title,
            created_at: serverTimestamp(),
          })
      })
      return conversationId
    },
    async sendMessage(conversationId: string, text: string, messageId: string) {
      if (
        !conversationId ||
        conversationId.includes('/') ||
        !messageId ||
        messageId.includes('/')
      )
        throw new Error('Invalid conversation.')
      const cleaned = text.trim()
      if (!cleaned || cleaned.length > 5000)
        throw new Error('Messages must contain 1–5,000 characters.')
      const ref = doc(
        collection(db, 'user_messages', conversationId, 'messages'),
        messageId,
      )
      await runTransaction(db, async (transaction) => {
        const existing = await transaction.get(ref)
        if (existing.exists()) {
          if (
            existing.data().sender_id !== userId ||
            existing.data().text !== cleaned
          )
            throw new Error('Please retry with a new message.')
          return
        }
        transaction.set(ref, {
          sender_id: userId,
          text: cleaned,
          sent_at: serverTimestamp(),
        })
      })
    },
  }
}
