import { after, before, beforeEach, test } from 'node:test'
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
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  type Firestore,
} from 'firebase/firestore'

let env: RulesTestEnvironment

const orgId = 'moderation-campus'
const postId = 'reported-post'
const reportId = 'test-report'

const postPath =
  `organizations/${orgId}/posts/${postId}`

const reportPath =
  `organizations/${orgId}/reports/${reportId}`

const notificationPath =
  'users/author/notifications/removal-notification'

function db(uid: string): Firestore {
  return env.authenticatedContext(uid)
    .firestore() as unknown as Firestore
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-moderation-rules',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  })
})

beforeEach(async () => {
  await env.clearFirestore()

  await env.withSecurityRulesDisabled(async context => {
    const database = context.firestore()

    await setDoc(doc(database, 'organizations', orgId), {
      organization_name: 'Moderation Campus',
    })

    for (const [uid, role] of [
      ['author', 'User'],
      ['reporter', 'User'],
      ['moderator', 'Moderator'],
      ['administrator', 'Administrator'],
    ]) {
      await setDoc(
        doc(
          database,
          'organizations',
          orgId,
          'organization_members',
          uid
        ),
        {
          user_id: uid,
          role,
          active: true,
          banned: false,
        }
      )
    }

    await setDoc(doc(database, postPath), {
      author_id: 'author',
      post_title: 'Test Backpack',
      resolved: false,
    })

    await setDoc(doc(database, reportPath), {
      post_id: postId,
      reporter_id: 'reporter',
      reason: 'Spam or misleading information',
      description: '',
      status: 'Pending',
      reported_at: Timestamp.now(),
    })

    await setDoc(doc(database, notificationPath), {
      type: 'post_removed',
      organization_id: orgId,
      report_id: reportId,
      post_id: postId,
      post_title: 'Test Backpack',
      reason: 'Violation of Terms of Service',
      read: false,
      created_at: Timestamp.now(),
    })
  })
})

after(async () => {
  if (env) await env.cleanup()
})

test('moderators can read reports but cannot resolve them directly', async () => {
  const database = db('moderator')

  await assertSucceeds(
    getDoc(doc(database, reportPath))
  )

  await assertFails(
    updateDoc(doc(database, reportPath), {
      status: 'Resolved',
      action_taken: 'Post deleted',
      moderator_reason: 'Terms of Service violation',
      reviewed_by: 'moderator',
      reviewer_first_name: 'Test',
      reviewer_last_name: 'Moderator',
      reviewed_at: serverTimestamp(),
    })
  )
})

test('administrators cannot bypass callable moderation', async () => {
  const database = db('administrator')

  await assertSucceeds(
    getDoc(doc(database, reportPath))
  )

  await assertFails(
    updateDoc(doc(database, reportPath), {
      status: 'Resolved',
      action_taken: 'No action',
      moderator_reason: 'No violation',
      reviewed_by: 'administrator',
      reviewed_at: serverTimestamp(),
    })
  )
})

test('clients cannot directly delete reported posts or reports', async () => {
  for (const uid of ['author', 'moderator', 'administrator']) {
    await assertFails(
      deleteDoc(doc(db(uid), postPath))
    )

    await assertFails(
      deleteDoc(doc(db(uid), reportPath))
    )
  }
})

test('users cannot create fraudulent removal notifications', async () => {
  await assertFails(
    setDoc(
      doc(db('author'), 'users/author/notifications/fake-removal'),
      {
        type: 'post_removed',
        organization_id: orgId,
        post_id: postId,
        reason: 'Fake moderation decision',
        read: false,
        created_at: serverTimestamp(),
      }
    )
  )
})

test('only the notification recipient can read the removal reason', async () => {
  const result = await assertSucceeds(
    getDoc(doc(db('author'), notificationPath))
  )

  assert.equal(
    result.data()?.reason,
    'Violation of Terms of Service'
  )

  for (const uid of [
    'reporter',
    'moderator',
    'administrator',
    'outsider',
  ]) {
    await assertFails(
      getDoc(doc(db(uid), notificationPath))
    )
  }
})

test('author can mark notification as read but cannot modify its reason', async () => {
  const ref = doc(db('author'), notificationPath)

  await assertSucceeds(
    updateDoc(ref, { read: true })
  )

  await assertFails(
    updateDoc(ref, { reason: 'Changed reason' })
  )

  await assertFails(
    updateDoc(ref, { post_title: 'Changed title' })
  )

  await assertFails(
    updateDoc(ref, { read: 'true' })
  )

  await assertFails(deleteDoc(ref))

  await assertFails(
    updateDoc(
      doc(db('reporter'), notificationPath),
      { read: false }
    )
  )

  const result = await getDoc(ref)

  assert.equal(result.data()?.read, true)
  assert.equal(
    result.data()?.reason,
    'Violation of Terms of Service'
  )
})

test('active members can still submit valid post reports', async () => {
  await assertSucceeds(
    setDoc(
      doc(db('reporter'), `organizations/${orgId}/reports/new-report`),
      {
        post_id: postId,
        reporter_id: 'reporter',
        reason: 'Spam or misleading information',
        description: 'This listing is misleading.',
        status: 'Pending',
        reported_at: serverTimestamp(),
      }
    )
  )
})
