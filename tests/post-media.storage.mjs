import { after, before, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'
import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage'

let env
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-lost-n-found',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  })
  await env.withSecurityRulesDisabled(async (context) => {
    for (const [uid, data] of Object.entries({
      alice: { active: true }, banned: { active: true, banned: true },
      suspended: { active: true, suspended_until: new Date(Date.now() + 60000) }, inactive: { active: false },
    })) {
      await setDoc(doc(context.firestore(), 'organizations/campus/organization_members', uid), data)
    }
    await setDoc(doc(context.firestore(), 'organizations/campus/posts/published'), { author_id: 'alice' })
  })
})
after(async () => { await env?.cleanup() })

function object(uid, postId = crypto.randomUUID(), owner = uid) {
  const context = uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()
  return ref(context.storage(), `post-media/campus/${owner || 'alice'}/${postId}/image`)
}
const upload = (target, size = 8, contentType = 'image/png') => uploadBytes(target, new Uint8Array(size), { contentType })

test('active owner uploads and reads; overwrite and deletion are blocked', async () => {
  const target = object('alice')
  await assertSucceeds(upload(target))
  await assertSucceeds(getBytes(target))
  await assertFails(upload(target))
  await assertFails(deleteObject(target))
})
test('rejects anonymous, nonmember, banned, inactive and impersonated uploads', async () => {
  for (const uid of [null, 'outsider', 'banned', 'suspended', 'inactive']) await assertFails(upload(object(uid)))
  await assertFails(upload(object('alice', crypto.randomUUID(), 'someone-else')))
})
test('rejects empty, oversized, unsupported and published-post uploads', async () => {
  await assertFails(upload(object('alice'), 0))
  await assertFails(upload(object('alice'), 5 * 1024 * 1024 + 1))
  await assertFails(upload(object('alice'), 8, 'image/svg+xml'))
  await assertFails(upload(object('alice'), 25 * 1024 * 1024 + 1, 'video/mp4'))
  await assertSucceeds(upload(object('alice'), 8, 'video/mp4'))
  await assertFails(upload(object('alice', 'published')))
})
test('another user cannot read staged images', async () => {
  const target = object('alice')
  await assertSucceeds(upload(target))
  await assertFails(getBytes(ref(env.authenticatedContext('outsider').storage(), target.fullPath)))
})
