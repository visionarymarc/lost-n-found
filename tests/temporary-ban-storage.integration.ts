import { before, after, beforeEach, test } from 'node:test'
import { readFileSync } from 'node:fs'

import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'

import {
  doc,
  setDoc,
  Timestamp,
} from 'firebase/firestore'

import {
  ref,
  uploadBytes,
} from 'firebase/storage'

let env: RulesTestEnvironment

const projectId = 'demo-ban-storage'
const hour = 60 * 60 * 1000

before(async () => {
  if (
    !process.env.FIRESTORE_EMULATOR_HOST ||
    !process.env.FIREBASE_STORAGE_EMULATOR_HOST
  ) {
    throw new Error('Firestore and Storage emulators are required')
  }

  env = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
    storage: {
      rules: readFileSync('storage.rules', 'utf8'),
    },
  })
})

after(async () => {
  await env?.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()
  await env.clearStorage()

  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()

    const members = {
      active: {
        active: true,
        banned: false,
      },
      suspended: {
        active: true,
        banned: false,
        suspended_until:
          Timestamp.fromMillis(Date.now() + hour),
      },
      expired: {
        active: true,
        banned: false,
        suspended_until:
          Timestamp.fromMillis(Date.now() - hour),
      },
      permanent: {
        active: true,
        banned: true,
        suspended_until:
          Timestamp.fromMillis(Date.now() - hour),
      },
      inactive: {
        active: false,
      },
      invalid: {
        active: true,
        suspended_until: 'invalid',
      },
    }

    for (const [uid, membership] of Object.entries(members)) {
      await setDoc(
        doc(db, `organizations/campus/organization_members/${uid}`),
        {
          user_id: uid,
          ...membership,
        },
      )
    }

    await setDoc(
      doc(db, 'organizations/other-campus/organization_members/suspended'),
      {
        user_id: 'suspended',
        active: true,
        banned: false,
      },
    )
  })
})

function upload(
  uid: string,
  organizationId = 'campus',
  ownerId = uid,
) {
  const storage = env.authenticatedContext(uid).storage()

  const media = ref(
    storage,
    `post-media/${organizationId}/${ownerId}/new-post/image.png`,
  )

  return uploadBytes(
    media,
    new Uint8Array([137, 80, 78, 71]),
    { contentType: 'image/png' },
  )
}

test('active members can upload media', async () => {
  await assertSucceeds(upload('active'))
})

test('suspended members cannot upload media', async () => {
  await assertFails(upload('suspended'))
})

test('expired suspension restores upload access', async () => {
  await assertSucceeds(upload('expired'))
})

test('permanently banned members cannot upload media', async () => {
  await assertFails(upload('permanent'))
})

test('inactive members cannot upload media', async () => {
  await assertFails(upload('inactive'))
})

test('invalid suspension timestamp blocks media uploads', async () => {
  await assertFails(upload('invalid'))
})

test('nonmembers cannot upload media', async () => {
  await assertFails(upload('outsider'))
})

test('suspension does not affect another organization', async () => {
  await assertSucceeds(upload('suspended', 'other-campus'))
})

test('members cannot upload under another user identity', async () => {
  await assertFails(upload('active', 'campus', 'expired'))
})
