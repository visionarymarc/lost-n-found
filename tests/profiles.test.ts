import { after, before, beforeEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, serverTimestamp, type Firestore } from 'firebase/firestore'
import { createProfileService, emptyProfile, validateProfile } from '../lostnfound-website/src/services/profiles.ts'

for (const [name, rules] of [
  ['local', 'firestore.rules'],
  ['production', 'docs/deployment/firestore.production.rules'],
]) {
  describe(`custom profiles (${name} rules)`, () => {
    let env: RulesTestEnvironment
    const db = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore
    before(async () => {
      if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('These tests require the Firestore emulator.')
      env = await initializeTestEnvironment({
        projectId: `demo-profile-${name}-tests`,
        firestore: { rules: readFileSync(rules, 'utf8') },
      })
    })
    beforeEach(async () => { await env.clearFirestore() })
    after(async () => { await env?.cleanup() })

    test('details and appearance persist, while only name and photo are shared', async () => {
      const service = createProfileService(db('alice'), 'alice')
      await service.saveProfile({ ...emptyProfile, displayName: '  Alice Custom  ', bio: 'Private biography', school: 'My school', workplace: 'My workplace', location: 'My city', bannerURL: 'data:image/webp;base64,YmFubmVy', ambientColor: '#aa77cc', photoURL: 'data:image/png;base64,aGVsbG8=' })
      const saved = await service.getProfile()
      assert.equal(saved?.displayName, 'Alice Custom')
      assert.equal(saved?.bio, 'Private biography')
      assert.equal(saved?.bannerURL, 'data:image/webp;base64,YmFubmVy')
      assert.equal(saved?.ambientColor, '#aa77cc')
      const shared = (await getDoc(doc(db('bob'), 'public_profiles/alice'))).data()!
      assert.deepEqual(Object.keys(shared).sort(), ['displayName', 'photoURL', 'updatedAt'])
      assert.equal(shared.displayName, 'Alice Custom')
      assert.equal(shared.photoURL, saved?.photoURL)
      await assertFails(getDoc(doc(db('bob'), 'profiles/alice')))
      await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'profiles/alice')))
      await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'public_profiles/alice')))
    })

    test('legacy profiles load with default appearance and remain editable', async () => {
      const legacy = { displayName: 'Older account', bio: '', school: '', workplace: '', location: '', photoURL: '' }
      await setDoc(doc(db('alice'), 'profiles/alice'), { ...legacy, updatedAt: serverTimestamp() })
      const service = createProfileService(db('alice'), 'alice')
      const profile = await service.getProfile()
      assert.equal(profile?.bannerURL, '')
      assert.equal(profile?.ambientColor, emptyProfile.ambientColor)
      await service.saveProfile({ ...profile!, bannerURL: 'data:image/webp;base64,YmFubmVy', ambientColor: '#448866' })
      assert.equal((await service.getProfile())?.ambientColor, '#448866')
    })

    test('rules reject forged ownership, invalid styles, extra fields and oversized details', async () => {
      const base = { ...emptyProfile, displayName: 'Alice', updatedAt: serverTimestamp() }
      for (const fields of [{ ambientColor: 'invalid' }, { ambientColor: '#12xz89' }, { ambientColor: null }, { bannerURL: 'https://example.com/banner.png' }, { bannerURL: 'data:image/webp;base64,' + 'A'.repeat(480000) }, { role: 'Administrator' }, { bio: 'x'.repeat(501) }, { displayName: ' ' }, { photoURL: 'https://example.com/track.png' }]) {
        await assertFails(setDoc(doc(db('alice'), 'profiles/alice'), { ...base, ...fields }))
      }
      await assertFails(createProfileService(db('bob'), 'alice').saveProfile({ ...emptyProfile, displayName: 'Forged' }))
      await assertFails(setDoc(doc(db('alice'), 'public_profiles/alice'), { displayName: 'Alice', photoURL: '', bio: 'Private', updatedAt: serverTimestamp() }))
      assert.equal((await getDoc(doc(db('alice'), 'profiles/alice'))).exists(), false)
    })

    test('removing images clears the private banner and both copies of the photo', async () => {
      const service = createProfileService(db('alice'), 'alice')
      await service.saveProfile({ ...emptyProfile, displayName: 'Alice', photoURL: 'data:image/png;base64,aGVsbG8=', bannerURL: 'data:image/webp;base64,YmFubmVy' })
      await service.saveProfile({ ...emptyProfile, displayName: 'Alice', photoURL: '' })
      assert.equal((await service.getProfile())?.photoURL, '')
      assert.equal((await service.getProfile())?.bannerURL, '')
      assert.equal((await getDoc(doc(db('bob'), 'public_profiles/alice'))).data()?.photoURL, '')
    })
  })
}

test('profile validation rejects invalid lighting colors and images before attempting a write', () => {
  assert.throws(() => validateProfile({ ...emptyProfile, displayName: 'Alice', ambientColor: '#12xz89' }), /lighting color/)
  assert.throws(() => validateProfile({ ...emptyProfile, displayName: 'Alice', bannerURL: 'https://example.com/banner.png' }), /JPG/)
  assert.throws(() => validateProfile({ ...emptyProfile, displayName: '   ' }), /display name/)
})
