import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc, Timestamp, type Firestore } from 'firebase/firestore'
import { createPostService } from '../lostnfound-website/src/services/posts.ts'

let env: RulesTestEnvironment
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-profile-activity-tests', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    for (const org of ['campus', 'work']) {
      await setDoc(doc(db, 'organizations', org), { organization_name: org })
      await setDoc(doc(db, `organizations/${org}/organization_members/alice`), { user_id: 'alice', active: true, role: 'User' })
    }
    await Promise.all(Array.from({ length: 29 }, (_, i) => setDoc(doc(db, `organizations/campus/posts/post-${i}`), {
      author_id: i === 28 ? 'bob' : 'alice', creation_date: Timestamp.fromMillis(1000000 - i * 1000),
      resolved: i === 27, post_title: `Post ${i}`,
    })))
    await setDoc(doc(db, 'organizations/work/posts/work-post'), { author_id: 'alice', creation_date: Timestamp.now(), resolved: false, post_title: 'Work keys' })
  })
})
after(async () => { await env?.cleanup() })

test('profile lists only own posts, with accurate counts and pagination across organizations', async () => {
  const service = createPostService(env.authenticatedContext('alice').firestore() as unknown as Firestore, 'alice')
  const org = { id: 'campus', name: 'campus' }
  const organizations = await service.listOrganizations()
  assert.equal(organizations.length, 2)
  assert.deepEqual(await service.getMyCounts('campus'), { total: 28, resolved: 1 })
  const first = await service.listPosts(org, true)
  assert.equal(first.posts.length, 24)
  const next = await service.listPosts(org, true, first.cursor)
  assert.equal(next.posts.length, 4)
  assert.equal(new Set([...first.posts, ...next.posts].map(post => post.id)).size, 28)
  assert.ok([...first.posts, ...next.posts].every(post => post.author_id === 'alice'))
  assert.equal((await service.listPosts({ id: 'work', name: 'work' }, true)).posts.length, 1)
})

test('resolved filtering finds older posts beyond the initial page; active filtering paginates', async () => {
  const service = createPostService(env.authenticatedContext('alice').firestore() as unknown as Firestore, 'alice')
  const org = { id: 'campus', name: 'campus' }
  const resolved = await service.listPosts(org, true, undefined, 'resolved')
  assert.deepEqual(resolved.posts.map(post => post.id), ['post-27'])
  const active = await service.listPosts(org, true, undefined, 'active')
  assert.equal(active.posts.length, 24)
  const next = await service.listPosts(org, true, active.cursor, 'active')
  assert.equal(next.posts.length, 3)
  assert.ok([...active.posts, ...next.posts].every(post => !post.resolved))
})
