import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc } from 'firebase/firestore'

test('production rules keep organization access and require functions for chats', async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-production-messaging', firestore: { rules: readFileSync('docs/deployment/firestore.production.rules', 'utf8') } })
  try {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore()
      await setDoc(doc(db, 'organizations/campus'), { organization_name: 'Campus' })
      await setDoc(doc(db, 'organizations/campus/organization_members/alice'), { active: true, user_id: 'alice' })
      await setDoc(doc(db, 'user_messages/chat'), { messenger_id: 'alice', poster_id: 'bob' })
    })
    const db = env.authenticatedContext('alice').firestore()
    await assertSucceeds(getDoc(doc(db, 'organizations/campus')))
    await assertFails(getDoc(doc(db, 'user_messages/chat')))
    await assertFails(setDoc(doc(db, 'user_messages/chat/messages/one'), { sender_id: 'alice', text: 'Hello' }))
  } finally {
    await env.cleanup()
  }
})
