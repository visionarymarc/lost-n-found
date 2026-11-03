import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, type Firestore } from 'firebase/firestore'
import { defaultProfilePictures, saveProfilePicture } from '../lostnfound-website/src/services/profilePictures.ts'

let env: RulesTestEnvironment
const db = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Local emulator required')
  env = await initializeTestEnvironment({
    projectId: 'demo-profile-pictures',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
after(async () => { await env.cleanup() })
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'users/alice'), {
      first_name: 'Alice', last_name: 'Demo', profile_picture: '', restricted: false,
    })
  })
})

test('all ten built-in pictures save to the existing account without changing its other fields', async () => {
  assert.equal(defaultProfilePictures.length, 10)
  for (const picture of defaultProfilePictures) {
    await saveProfilePicture(db('alice'), 'alice', picture.src)
    assert.deepEqual((await getDoc(doc(db('alice'), 'users/alice'))).data(), {
      first_name: 'Alice', last_name: 'Demo', profile_picture: picture.src, restricted: false,
    })
  }
})

test('custom pictures persist, but another member cannot change the picture', async () => {
  const image = 'data:image/webp;base64,aGVsbG8='
  await saveProfilePicture(db('alice'), 'alice', image)
  assert.equal((await getDoc(doc(db('alice'), 'users/alice'))).data()?.profile_picture, image)
  await assertFails(saveProfilePicture(db('bob'), 'alice', defaultProfilePictures[0].src))
  await assertFails(setDoc(doc(db('newcomer'), 'users/newcomer'), { profile_picture: image }))
})

test('picture updates cannot change permissions or bypass validation', async () => {
  const own = doc(db('alice'), 'users/alice')
  for (const extra of [{ restricted: true }, { role: 'ADMIN' }, { first_name: 'Changed' }]) {
    await assertFails(updateDoc(own, { profile_picture: defaultProfilePictures[0].src, ...extra }))
  }
  for (const picture of [
    '/avatars/avatar-11.svg', 'https://external.example/photo.png',
    'data:image/svg+xml;base64,aGVsbG8=', 'data:image/webp;base64,' + 'a'.repeat(160000), 123,
  ]) {
    await assertFails(updateDoc(own, { profile_picture: picture }))
  }
})
