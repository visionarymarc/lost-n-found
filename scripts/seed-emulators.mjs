import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'

// Fixed demo project and loopback hosts prevent accidental production seeding.
const projectId = 'demo-lost-n-found'
const password = 'LocalDemo123!'
const authUrl = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:'

async function demoUser(email) {
  const request = async action => fetch(`${authUrl}${action}?key=demo-api-key`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  })
  let response = await request('signUp')
  let body = await response.json()
  if (!response.ok && body.error?.message === 'EMAIL_EXISTS') {
    response = await request('signInWithPassword')
    body = await response.json()
  }
  if (!response.ok) throw new Error(`Unable to create/sign in local demo user: ${email}`)
  return body.localId
}

let env
try {
  env = await initializeTestEnvironment({
    projectId, firestore: { host: '127.0.0.1', port: 8080 },
  })
  const users = []
  for (const email of ['alice@example.test', 'bob@example.test']) {
    users.push({ email, uid: await demoUser(email) })
  }
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'organizations/campus'), { name: 'Demo campus' })
    for (const user of users) {
      await setDoc(doc(db, 'organizations/campus/members', user.uid), { role: 'member' })
    }
  })
  console.log('Seeded local organization: campus')
  console.log('Demo users: alice@example.test, bob@example.test')
  console.log(`Local demo password: ${password}`)
} catch {
  console.error('Local seeding failed. Start npm run emulators and retry; check the emulator logs.')
  process.exitCode = 1
} finally {
  await env?.cleanup()
}
