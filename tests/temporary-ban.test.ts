
import { before, after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'

import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  type Firestore,
} from 'firebase/firestore'

let env: RulesTestEnvironment

const projectId = 'demo-temporary-ban-rules'
const hour = 60 * 60 * 1000

function db(uid: string): Firestore {
  return env.authenticatedContext(uid)
    .firestore() as unknown as Firestore
}

function memberPath(uid: string, org = 'campus') {
  return `organizations/${org}/organization_members/${uid}`
}

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Firestore emulator required')
  }

  env = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  })
})

after(async () => {
  await env?.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()

  await env.withSecurityRulesDisabled(async context => {
    const admin = context.firestore()
    const future = Timestamp.fromMillis(Date.now() + hour)
    const past = Timestamp.fromMillis(Date.now() - hour)

    for (const org of ['campus', 'other-campus']) {
      await setDoc(doc(admin, `organizations/${org}`), {
        organization_name: org,
      })
    }

    const memberships = [
      {
        uid: 'alice',
        role: 'User',
        active: true,
      },
      {
        uid: 'bob',
        role: 'User',
        active: true,
        suspended_until: future,
      },
      {
        uid: 'expired',
        role: 'User',
        active: true,
        suspended_until: past,
      },
      {
        uid: 'moderator',
        role: 'Moderator',
        active: true,
      },
      {
        uid: 'suspended-mod',
        role: 'Moderator',
        active: true,
        suspended_until: future,
      },
      {
        uid: 'permanent',
        role: 'User',
        active: true,
        banned: true,
        suspended_until: past,
      },
      {
        uid: 'inactive',
        role: 'User',
        active: false,
        suspended_until: past,
      },
      {
        uid: 'invalid',
        role: 'User',
        active: true,
        suspended_until: 'invalid',
      },
    ]

    for (const member of memberships) {
      const { uid, ...data } = member

      await setDoc(doc(admin, memberPath(uid)), {
        user_id: uid,
        ...data,
      })
    }

    await setDoc(
      doc(admin, memberPath('bob', 'other-campus')),
      {
        user_id: 'bob',
        role: 'User',
        active: true,
      },
    )

    for (const org of ['campus', 'other-campus']) {
      await setDoc(
        doc(admin, `organizations/${org}/posts/bag`),
        {
          author_id: 'alice',
          post_title: 'Blue backpack',
          resolved: false,
        },
      )
    }

    await setDoc(
      doc(admin, 'organizations/campus/reports/report-one'),
      {
        post_id: 'bag',
        reporter_id: 'bob',
        status: 'Pending',
      },
    )

    await setDoc(
      doc(admin, 'users/bob/notifications/suspension-one'),
      {
        type: 'user_suspended',
        organization_id: 'campus',
        reason: 'Repeated violations',
        duration_hours: 1,
        suspended_until: future,
        read: false,
        created_at: Timestamp.now(),
      },
    )

    await setDoc(
      doc(admin, 'user_messages/chat-one'),
      {
        messenger_id: 'bob',
        poster_id: 'alice',
        organization_id: 'campus',
        post_id: 'bag',
        post_title: 'Blue backpack',
        created_at: Timestamp.now(),
      },
    )
  })
})

test('active members can access posts', async () => {
  await assertSucceeds(
    getDoc(doc(db('alice'), 'organizations/campus/posts/bag')),
  )
})

test('suspended members cannot access posts', async () => {
  await assertFails(
    getDoc(doc(db('bob'), 'organizations/campus/posts/bag')),
  )
})

test('expired suspension restores post access', async () => {
  await assertSucceeds(
    getDoc(doc(db('expired'), 'organizations/campus/posts/bag')),
  )
})

test('permanent bans remain enforced after expiration', async () => {
  await assertFails(
    getDoc(doc(db('permanent'), 'organizations/campus/posts/bag')),
  )
})

test('inactive memberships remain restricted', async () => {
  await assertFails(
    getDoc(doc(db('inactive'), 'organizations/campus/posts/bag')),
  )
})

test('invalid suspension timestamps deny access', async () => {
  await assertFails(
    getDoc(doc(db('invalid'), 'organizations/campus/posts/bag')),
  )
})

test('suspension is isolated to its organization', async () => {
  await assertFails(
    getDoc(doc(db('bob'), 'organizations/campus/posts/bag')),
  )

  await assertSucceeds(
    getDoc(doc(db('bob'), 'organizations/other-campus/posts/bag')),
  )
})

test('suspended members can read their own membership', async () => {
  const snapshot = await assertSucceeds(
    getDoc(doc(db('bob'), memberPath('bob'))),
  )

  assert.equal(snapshot.exists(), true)
  assert.ok(snapshot.data()?.suspended_until)
})

test('members cannot remove their own suspension', async () => {
  await assertFails(
    updateDoc(doc(db('bob'), memberPath('bob')), {
      suspended_until: Timestamp.fromMillis(0),
    }),
  )
})

test('suspended users can read their notification', async () => {
  await assertSucceeds(
    getDoc(
      doc(db('bob'), 'users/bob/notifications/suspension-one'),
    ),
  )
})

test('suspension notifications remain private', async () => {
  await assertFails(
    getDoc(
      doc(db('alice'), 'users/bob/notifications/suspension-one'),
    ),
  )
})

test('suspended users can mark notifications as read', async () => {
  await assertSucceeds(
    updateDoc(
      doc(db('bob'), 'users/bob/notifications/suspension-one'),
      { read: true },
    ),
  )
})

test('suspended moderators cannot access moderation reports', async () => {
  await assertFails(
    getDocs(
      collection(db('suspended-mod'), 'organizations/campus/reports'),
    ),
  )

  await assertSucceeds(
    getDocs(
      collection(db('moderator'), 'organizations/campus/reports'),
    ),
  )
})

test('suspended participants cannot send new messages', async () => {
  await assertFails(
    setDoc(doc(db('bob'), 'user_messages/chat-one/messages/blocked'), {
      sender_id: 'bob',
      text: 'Blocked message',
      sent_at: serverTimestamp(),
    }),
  )
})

test('suspended participants retain conversation history access', async () => {
  await assertSucceeds(
    getDoc(doc(db('bob'), 'user_messages/chat-one')),
  )
})

test('active participants can still send messages', async () => {
  await assertSucceeds(
    setDoc(doc(db('alice'), 'user_messages/chat-one/messages/allowed'), {
      sender_id: 'alice',
      text: 'Hello',
      sent_at: serverTimestamp(),
    }),
  )
})

test('suspended users cannot submit new reports', async () => {
  await assertFails(
    setDoc(doc(db('bob'), 'organizations/campus/reports/new-report'), {
      post_id: 'bag',
      reporter_id: 'bob',
      reason: 'Inappropriate content',
      description: 'Example report',
      status: 'Pending',
      reported_at: serverTimestamp(),
    }),
  )
})
