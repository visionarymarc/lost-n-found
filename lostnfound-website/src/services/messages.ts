import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  getDocs,
  query,
  where,
  writeBatch,
  type Firestore,
  type Timestamp,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore'
import type { Post } from './posts'
import { httpsCallable } from 'firebase/functions'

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
  last_updated_at?: Timestamp | null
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
  edited?: boolean
  edited_at?: Timestamp | null
}

export function createMessageService(db: Firestore, userId: string) {
  if (!userId || userId.includes('/'))
    throw new Error('Sign in to use messages.')

  return {
       async startConversation(post: Post): Promise<string> {
      if (post.author_id === userId)
        throw new Error('This is your own post.')

      if (typeof window === 'undefined') {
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
              poster_id: post.author_id,
              organization_id: post.organizationId,
              post_id: post.id,
              post_title: post.post_title,
              created_at: serverTimestamp(),
            })
        })
        return conversationId
      }

      const { functions } = await import('../firebase/config')

      const createItemChat = httpsCallable<
        { organizationUid: string; postId: string },
        { conversationId: string }
      >(functions, 'createItemChat')

      const result = await createItemChat({
        organizationUid: post.organizationId,
        postId: post.id,
      })

      return result.data.conversationId
    },

    async editMessage(
      conversationId: string,
      messageId: string,
      text: string
    ) {
      if (
        !conversationId ||
        conversationId.includes('/') ||
        !messageId ||
        messageId.includes('/')
      ) {
        throw new Error('Invalid conversation.')
      }

      const cleaned = text.trim()

      if (!cleaned || cleaned.length > 5000) {
        throw new Error('Messages must contain 1–5,000 characters.')
      }

      const messageRef = doc(
        db,
        'user_messages',
        conversationId,
        'messages',
        messageId
      )

      await updateDoc(messageRef, {
        text: cleaned,
        edited: true,
        edited_at: serverTimestamp(),
      })
    },

    async sendMessage(
      conversationId: string,
      text: string,
      messageId: string
    ) {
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
        messageId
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

        transaction.update(
          doc(db, 'user_messages', conversationId),
          {
            last_updated_at: serverTimestamp(),
          }
        )
      })
    },
  }
}

export async function deletePostConversations(db: Firestore, organizationId: string, postId: string) {
  // Find conversations associated with this post and organization.
  const conversationsQuery = query(
    collection(db, 'user_messages'),
    where('post_id', '==', postId),
    where('organization_id', '==', organizationId)
  );

  const conversationsSnapshot = await getDocs(conversationsQuery);

  for (const conversation of conversationsSnapshot.docs) {
    // Retrieve all messages in this conversation.
    const messagesRef = collection(
      db,
      'user_messages',
      conversation.id,
      'messages'
    );

    const messagesSnapshot = await getDocs(messagesRef);

    // Delete messages in batches of 450.
    for (let i = 0; i < messagesSnapshot.docs.length; i += 450) {
      const batch = writeBatch(db);

      const messageChunk = messagesSnapshot.docs.slice(i, i + 450);

      messageChunk.forEach(message => {
        batch.delete(message.ref);
      });

      await batch.commit();
    }

    // Delete the conversation after its messages are deleted.
    await deleteDoc(conversation.ref);
  }
}
