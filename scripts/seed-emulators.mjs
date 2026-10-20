import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'

const projectId = 'demo-lost-n-found'
const password = 'LocalDemo123!'
const authUrl =
  'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:'

async function demoUser(email) {
  const request = async action =>
    fetch(`${authUrl}${action}?key=demo-api-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    })

  let response = await request('signUp')
  let body = await response.json()

  if (!response.ok && body.error?.message === 'EMAIL_EXISTS') {
    response = await request('signInWithPassword')
    body = await response.json()
  }

  if (!response.ok) {
    throw new Error(
      `Unable to create/sign in local demo user: ${email}`
    )
  }

  return body.localId
}

let env

try {
  env = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
    },
  })

  const users = []

  for (const email of [
    'alice@example.test',
    'bob@example.test',
  ]) {
    users.push({
      email,
      uid: await demoUser(email),
    })
  }

  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()

    await setDoc(doc(db, 'organizations/campus'), {
      organization_name: 'Demo Campus',
      organization_email: 'lostandfound@example.test',
      org_phone_number: '555-555-0100',
      org_room_number: 'Student Services Center',
      creation_date: new Date(),
      email_domain: 'example.test',
      allow_external_email: true,
    })

    for (const user of users) {
      const firstName =
        user.email === 'alice@example.test'
          ? 'Alice'
          : 'Bob'

      await setDoc(doc(db, 'users', user.uid), {
        first_name: firstName,
        last_name: 'Demo',
        email: user.email,
        profile_picture: '',
        creation_date: new Date(),
        restricted: false,
      })

      await setDoc(
        doc(
          db,
          'organizations/campus/organization_members',
          user.uid
        ),
        {
          user_id: user.uid,
          first_name: firstName,
          last_name: 'Demo',
          profile_picture: '',
          role: 'USER',
          join_date: new Date(),
          active: true,
        }
      )
    }
  })

  console.log('Seeded local organization: campus')
  console.log(
    'Demo users: alice@example.test, bob@example.test'
  )
  console.log(`Local demo password: ${password}`)
} catch (error) {
  console.error(
    'Local seeding failed. Start npm run emulators and retry; check the emulator logs.'
  )
  console.error(error)
  process.exitCode = 1
} finally {
  await env?.cleanup()
}