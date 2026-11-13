import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc, Timestamp } from 'firebase/firestore'

const projectId = process.env.VITE_FIREBASE_PROJECTID || 'lostnfound-website'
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

      const profile = {
        displayName: `${firstName} Demo`, bio: firstName === 'Alice' ? 'A campus regular, library enthusiast, and firm believer that small acts make a big difference.' : 'Usually around the student center. Happy to help things find their way home.',
        workplace: firstName === 'Alice' ? 'Campus Library' : '', school: 'Demo Campus', location: 'Farmingdale, NY', photoURL: '', updatedAt: new Date(),
      }
      await setDoc(doc(db, 'profiles', user.uid), profile)
      await setDoc(doc(db, 'public_profiles', user.uid), { displayName: profile.displayName, photoURL: '', updatedAt: new Date() })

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
          role: user.email === 'alice@example.test' ? 'Administrator' : 'User',
          join_date: new Date(),
          active: true,
        }
      )
    }

    const demoPosts = [
      { id: 'demo-headphones', author: 1, title: 'Headphones looking for their person', body: 'Found a pair of over-ear headphones near the quiet study area. Tell me the color and a detail about the case so I can get them back to you.', category: 'electronics', type: 'found', location: 'Library, second floor', resolved: false },
      { id: 'demo-keys', author: 0, title: 'A little help finding my keys?', body: 'Last seen near the student center on my way to class. There is a distinctive keychain attached that I can describe. Thanks for keeping an eye out!', category: 'keys', type: 'lost', location: 'Student center', resolved: false },
      { id: 'demo-backpack', author: 0, title: 'Blue backpack, back where it belongs', body: 'This backpack was handed in at the library desk and is now reunited with its owner. Thanks for looking out for each other.', category: 'bags', type: 'found', location: 'Campus Library', resolved: true },
      { id: 'demo-sweater', author: 1, title: 'A cozy sweater left behind', body: 'Picked up a sweater after the afternoon lecture. If it is yours, send a message with the brand and size so we can arrange a return.', category: 'clothing', type: 'found', location: 'Science building', resolved: false },
    ]
    for (const [index, post] of demoPosts.entries()) {
      await setDoc(doc(db, 'organizations/campus/posts', post.id), {
        author_id: users[post.author].uid, creation_date: Timestamp.fromMillis(Date.now() - index * 3600000), resolved: post.resolved,
        post_title: post.title, post_body: post.body, item_category: post.category, item_images: [], item_type: post.type,
        item_location: post.location, occurred_at: Timestamp.fromMillis(Date.now() - 86400000),
      })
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
