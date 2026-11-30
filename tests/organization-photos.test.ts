import { after, before, beforeEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, deleteField, Timestamp } from 'firebase/firestore'

for (const [name, rules] of [['local', 'firestore.rules'], ['production', 'docs/deployment/firestore.production.rules']]) {
  describe(`organization photos (${name} rules)`, () => {
    let env: RulesTestEnvironment
    const db = (uid: string) => env.authenticatedContext(uid).firestore()
    before(async () => {
      env = await initializeTestEnvironment({ projectId: `demo-org-photo-${name}`, firestore: { rules: readFileSync(rules, 'utf8') } })
    })
    beforeEach(async () => {
      await env.clearFirestore()
      await env.withSecurityRulesDisabled(async context => {
        const store = context.firestore()
        await setDoc(doc(store, 'organizations/campus'), { organization_name: 'Campus' })
        await setDoc(doc(store, 'organizations/other'), { organization_name: 'Other' })
        for (const [uid, role, extra] of [
          ['admin', 'Administrator', {}], ['member', 'User', {}], ['moderator', 'Moderator', {}],
          ['inactive', 'Administrator', { active: false }], ['banned', 'Administrator', { banned: true }],
          ['suspended', 'Administrator', { suspended_until: Timestamp.fromMillis(Date.now() + 3600000) }],
        ] as const) {
          await setDoc(doc(store, 'organizations/campus/organization_members', uid), { user_id: uid, active: true, role, ...extra })
        }
      })
    })
    after(async () => { await env?.cleanup() })

    test('administrator can upload, replace, and remove a logo; members can read it', async () => {
      const ref = doc(db('admin'), 'organizations/campus')
      for (const logoURL of ['data:image/webp;base64,aGVsbG8=', 'data:image/png;base64,cGhvdG8=', '']) {
        await updateDoc(ref, { logoURL })
        assert.equal((await getDoc(doc(db('member'), 'organizations/campus'))).get('logoURL'), logoURL)
      }
    })

    test('other members, suspended administrators, outsiders and guests cannot change photos', async () => {
      for (const uid of ['member', 'moderator', 'inactive', 'banned', 'suspended', 'outsider']) {
        await assertFails(updateDoc(doc(db(uid), 'organizations/campus'), { logoURL: '' }))
      }
      await assertFails(updateDoc(doc(db('admin'), 'organizations/other'), { logoURL: '' }))
      await assertFails(updateDoc(doc(env.unauthenticatedContext().firestore(), 'organizations/campus'), { logoURL: '' }))
    })

    test('photo validation rejects external URLs, SVG, oversized images and invalid values', async () => {
      for (const logoURL of ['https://example.com/logo.png', 'data:image/svg+xml;base64,aGVsbG8=', 'data:image/webp;base64,' + 'A'.repeat(160000), null, 5]) {
        await assertFails(updateDoc(doc(db('admin'), 'organizations/campus'), { logoURL }))
      }
      await updateDoc(doc(db('admin'), 'organizations/campus'), { logoURL: '' })
      await assertFails(updateDoc(doc(db('admin'), 'organizations/campus'), { logoURL: deleteField() }))
    })
  })
}
