import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc, type Firestore } from 'firebase/firestore'
import { getUserStatistics } from '../lostnfound-website/src/services/statistics.ts'

let env: RulesTestEnvironment
const db = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Local emulator required')
  env = await initializeTestEnvironment({
    projectId: 'demo-statistics',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
after(async () => { await env.cleanup() })
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore() as unknown as Firestore
    for (const [id, active] of [['campus', true], ['library', true], ['former', false]] as const) {
      await setDoc(doc(database, 'organizations', id), { organization_name: id })
      await setDoc(doc(database, 'organizations', id, 'organization_members', 'alice'), {
        user_id: 'alice', role: 'USER', active,
      })
      // More than a feed page of posts, plus another user's posts.
      for (let i = 0; i < 30; i++) {
        await setDoc(doc(database, 'organizations', id, 'posts', String(i)), {
          author_id: i < 27 ? 'alice' : 'bob', resolved: i < 9,
        })
      }
    }
  })
})

test('counts every own post across active communities without any profile documents', async () => {
  const stats = await getUserStatistics(db('alice'), 'alice')
  assert.equal(stats.total, 54)
  assert.equal(stats.resolved, 18)
  assert.deepEqual(stats.communities, [
    { id: 'campus', name: 'campus', total: 27, resolved: 9 },
    { id: 'library', name: 'library', total: 27, resolved: 9 },
  ])
})

test('a user without memberships gets real zero totals', async () => {
  assert.deepEqual(await getUserStatistics(db('newcomer'), 'newcomer'), {
    total: 0, resolved: 0, communities: [],
  })
})

test('a denied community fails the request instead of returning incomplete totals', async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'organizations/library/organization_members/alice'), {
      user_id: 'alice', role: 'USER', active: true, banned: true,
    })
  })
  await assert.rejects(getUserStatistics(db('alice'), 'alice'), { code: 'permission-denied' })
})

test('cannot use the statistics service to inspect another user’s memberships', async () => {
  await assert.rejects(getUserStatistics(db('bob'), 'alice'), { code: 'permission-denied' })
})
