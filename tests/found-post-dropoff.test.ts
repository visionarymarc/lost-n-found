import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  doc,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Firestore,
} from 'firebase/firestore'
import { createPostService } from '../lostnfound-website/src/services/posts.ts'
import { listLocations } from '../lostnfound-website/src/services/locations.ts'

let env: RulesTestEnvironment
const client = (uid: string) =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST)
    throw new Error('Firestore emulator required')
  env = await initializeTestEnvironment({
    projectId: 'demo-found-dropoff',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, 'organizations', 'test-org'), {
      organization_name: 'Test Campus',
    })
    await setDoc(
      doc(db, 'organizations', 'test-org', 'organization_members', 'alice'),
      {
        user_id: 'alice',
        active: true,
        banned: false,
        role: 'Member',
      },
    )
    // Locations: one active, one inactive
    await setDoc(
      doc(db, 'organizations', 'test-org', 'locations', 'loc-front-desk'),
      {
        name: 'Front Desk',
        active: true,
      },
    )
    await setDoc(
      doc(db, 'organizations', 'test-org', 'locations', 'loc-old-gym'),
      {
        name: 'Old Gym',
        active: false,
      },
    )
    // Found posts representing the 3 drop-off location modes created via Cloud Functions
    await setDoc(
      doc(db, 'organizations', 'test-org', 'posts', 'post-blank-found'),
      {
        author_id: 'alice',
        creation_date: Timestamp.fromMillis(Date.now() - 3000),
        resolved: false,
        post_title: 'Found Keys',
        post_body: 'Found a set of bronze keys near the path.',
        item_category: 'keys',
        item_images: [],
        item_type: 'found',
        item_location: '',
        occurred_at: Timestamp.now(),
      },
    )
    await setDoc(
      doc(db, 'organizations', 'test-org', 'posts', 'post-custom-found'),
      {
        author_id: 'alice',
        creation_date: Timestamp.fromMillis(Date.now() - 2000),
        resolved: false,
        post_title: 'Found Umbrella',
        post_body: 'Black umbrella left behind.',
        item_category: 'other',
        item_images: [],
        item_type: 'found',
        item_location: 'Benches by North Garden',
        occurred_at: Timestamp.now(),
      },
    )
    await setDoc(
      doc(db, 'organizations', 'test-org', 'posts', 'post-org-found'),
      {
        author_id: 'alice',
        creation_date: Timestamp.fromMillis(Date.now() - 1000),
        resolved: false,
        post_title: 'Found Water Bottle',
        post_body: 'Blue hydro flask found on a table.',
        item_category: 'other',
        item_images: [],
        item_type: 'found',
        item_location: 'Front Desk',
        location_id: 'loc-front-desk',
        occurred_at: Timestamp.now(),
      },
    )
  })
})

after(async () => {
  await env.cleanup()
})

test('listLocations retrieves only active locations', async () => {
  const db = client('alice')
  const locations = await listLocations(db, 'test-org')
  assert.equal(locations.length, 1)
  assert.equal(locations[0].id, 'loc-front-desk')
  assert.equal(locations[0].name, 'Front Desk')
  assert.equal(locations[0].active, true)
})

test('post service reads found posts with blank, custom, and organization drop-off locations', async () => {
  const db = client('alice')
  const service = createPostService(db, 'alice')

  const blankPost = await service.getPost('test-org', 'post-blank-found')
  assert.equal(blankPost?.item_type, 'found')
  assert.equal(blankPost?.item_location, '')
  assert.equal(blankPost?.location_id, undefined)

  const customPost = await service.getPost('test-org', 'post-custom-found')
  assert.equal(customPost?.item_type, 'found')
  assert.equal(customPost?.item_location, 'Benches by North Garden')
  assert.equal(customPost?.location_id, undefined)

  const orgPost = await service.getPost('test-org', 'post-org-found')
  assert.equal(orgPost?.item_type, 'found')
  assert.equal(orgPost?.item_location, 'Front Desk')
  assert.equal(orgPost?.location_id, 'loc-front-desk')

  const listed = await service.listPosts({ id: 'test-org', name: 'Test Campus' })
  assert.equal(listed.posts.length, 3)
})

test('direct client Firestore post writes remain denied so Cloud Functions validate drop-off locations', async () => {
  const db = client('alice')
  await assertFails(
    setDoc(doc(db, 'organizations', 'test-org', 'posts', 'client-bypass'), {
      author_id: 'alice',
      creation_date: serverTimestamp(),
      resolved: false,
      post_title: 'Found Wallet',
      post_body: 'Wallet found outside.',
      item_category: 'other',
      item_images: [],
      item_type: 'found',
      item_location: '',
      occurred_at: Timestamp.now(),
    }),
  )
})
