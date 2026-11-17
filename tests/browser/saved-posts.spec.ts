import { test, expect, type Page } from '@playwright/test'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDocs, setDoc, Timestamp, updateDoc } from 'firebase/firestore'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const orgId = 'saved-posts-browser'
const title = 'Headphones to revisit'
const password = 'LocalDemo123!'
let env: RulesTestEnvironment
let aliceId: string
let bobId: string

async function account(email: string) {
  const url = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:'
  const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) }
  let response = await fetch(`${url}signUp?key=demo-api-key`, options)
  if (!response.ok) response = await fetch(`${url}signInWithPassword?key=demo-api-key`, options)
  if (!response.ok) throw new Error('Could not sign in to the local test account')
  return (await response.json()).localId as string
}

async function login(page: Page, email = 'saved-alice@example.test', path = '/saved-posts') {
  await page.goto(path)
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${path}$`))
}

async function logout(page: Page) {
  await page.getByRole('button', { name: 'User menu', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Log out', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
}

async function saveFromDetail(page: Page) {
  await page.goto(`/items/${orgId}/headphones`)
  await page.getByRole('button', { name: 'Save post', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Unsave post' })).toHaveAttribute('aria-pressed', 'true')
}

test.beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-lost-n-found',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
  })
  aliceId = await account('saved-alice@example.test')
  bobId = await account('saved-bob@example.test')
})

test.beforeEach(async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, 'organizations', orgId), { organization_name: 'Saved posts test community' })
    for (const [uid, name] of [[aliceId, 'Alice'], [bobId, 'Bob']]) {
      const bookmarks = await getDocs(collection(db, 'users', uid, 'saved_posts'))
      await Promise.all(bookmarks.docs.map((bookmark) => deleteDoc(bookmark.ref)))
      await setDoc(doc(db, 'users', uid), { first_name: name, last_name: 'Tester' })
      await setDoc(doc(db, 'organizations', orgId, 'organization_members', uid), { user_id: uid, active: true, banned: false, role: 'User' })
    }
    for (const [id, postTitle] of [['headphones', title], ['keys', 'Keys to revisit']]) {
      await setDoc(doc(db, 'organizations', orgId, 'posts', id), {
        author_id: bobId, first_name: 'Bob', last_name: 'Tester', profile_picture: '',
        post_title: postTitle, post_body: 'Describe the case to help confirm this is yours.',
        item_type: 'found', item_category: 'electronics', item_location: 'Library', item_images: [],
        resolved: false, creation_date: Timestamp.now(), occurred_at: Timestamp.now(),
      })
    }
  })
})

test.afterAll(async () => { await env?.cleanup() })

test('save from Discover, sync across tabs, persist after reload, and open details and an existing chat', async ({ page, context }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await login(page, undefined, '/loggedin')
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
  await card.getByRole('button', { name: 'Save post', exact: true }).click()
  await expect(card.getByRole('button', { name: 'Unsave post' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('navigation', { name: 'Main navigation', exact: true }).getByRole('link', { name: 'Saved posts' }).click()
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()

  const otherTab = await context.newPage()
  await otherTab.goto(`/items/${orgId}/headphones`)
  await otherTab.getByRole('button', { name: 'Unsave post' }).click()
  await expect(page.getByRole('heading', { name: 'Keep a possible match for later' })).toBeVisible()
  await otherTab.getByRole('button', { name: 'Save post', exact: true }).click()
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await otherTab.close()

  await page.getByRole('link', { name: title, exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/items/${orgId}/headphones$`))
  // Existing chat integration: main's local rules currently reject the identity
  // fields sent when creating a new conversation. Do not change chat policy here.
  const conversationId = createHash('sha256').update(JSON.stringify([orgId, 'headphones', ...[aliceId, bobId].sort()])).digest('hex')
  await env.withSecurityRulesDisabled(async (admin) => {
    await setDoc(doc(admin.firestore(), 'user_messages', conversationId), {
      messenger_id: aliceId, poster_id: bobId, organization_id: orgId,
      post_id: 'headphones', post_title: title, created_at: Timestamp.now(),
    })
  })
  await page.getByRole('button', { name: 'Message about this item' }).click()
  await expect(page).toHaveURL(/\/messages\/[a-f0-9]+$/)
  expect(errors).toEqual([])
})

test('saved lists stay private when switching accounts and survive signing back in', async ({ page }) => {
  await login(page)
  await saveFromDetail(page)
  await logout(page)
  await login(page, 'saved-bob@example.test')
  await expect(page.getByRole('heading', { name: 'Keep a possible match for later' })).toBeVisible()
  await expect(page.getByRole('heading', { name: title, exact: true })).toHaveCount(0)
  await logout(page)
  await login(page)
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Unsave post' }).click()
  await expect(page.getByRole('heading', { name: 'Keep a possible match for later' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Keep a possible match for later' })).toBeVisible()
})

test('saved posts reflect resolution and deletion without keeping deleted content', async ({ page }) => {
  await login(page)
  await saveFromDetail(page)
  await page.goto('/saved-posts')
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await env.withSecurityRulesDisabled(async (context) => {
    await updateDoc(doc(context.firestore(), 'organizations', orgId, 'posts', 'headphones'), { resolved: true })
  })
  await expect(page.locator('.status-badge')).toHaveText('Resolved')
  await expect(page.getByRole('button', { name: 'A happy reunion' })).toBeDisabled()
  await env.withSecurityRulesDisabled(async (context) => {
    await deleteDoc(doc(context.firestore(), 'organizations', orgId, 'posts', 'headphones'))
  })
  await expect(page.getByRole('heading', { name: 'Post unavailable' })).toBeVisible()
  await expect(page.getByText(title, { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Remove bookmark' }).click()
  await expect(page.getByRole('heading', { name: 'Keep a possible match for later' })).toBeVisible()
})

test('revoking membership hides a saved post and still permits removing its bookmark', async ({ page }) => {
  await login(page)
  await saveFromDetail(page)
  await page.goto('/saved-posts')
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await env.withSecurityRulesDisabled(async (context) => {
    await updateDoc(doc(context.firestore(), 'organizations', orgId, 'organization_members', aliceId), { active: false })
  })
  await expect(page.getByRole('heading', { name: 'Post unavailable' })).toBeVisible()
  await expect(page.getByText(title, { exact: true })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Post unavailable' })).toBeVisible()
  await page.getByRole('button', { name: 'Remove bookmark' }).click()
  await expect(page.getByRole('heading', { name: 'Keep a possible match for later' })).toBeVisible()
})

test('saved posts are accessible from mobile navigation without horizontal overflow', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await login(page)
  await saveFromDetail(page)
  await page.goto(`/items/${orgId}/keys`)
  await page.getByRole('button', { name: 'Save post', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Unsave post' })).toBeEnabled()
  await page.goto('/saved-posts')
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(page.getByRole('main')).toHaveCSS('opacity', '1')
  await page.screenshot({ path: testInfo.outputPath('saved-posts-desktop.png'), fullPage: true, animations: 'disabled' })
  await page.setViewportSize({ width: 390, height: 844 })
  const navigation = page.getByRole('navigation', { name: 'Mobile navigation', exact: true })
  await navigation.getByRole('link', { name: 'Discover', exact: true }).click()
  await navigation.getByRole('link', { name: 'Saved', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Saved posts', exact: true })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(page.getByRole('main')).toHaveCSS('opacity', '1')
  await page.screenshot({ path: testInfo.outputPath('saved-posts-mobile.png'), fullPage: true, animations: 'disabled' })
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('failed saves show an error and do not leave a bookmark', async ({ page }) => {
  await login(page, undefined, `/items/${orgId}/headphones`)
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await env.withSecurityRulesDisabled(async (context) => {
    await deleteDoc(doc(context.firestore(), 'organizations', orgId, 'posts', 'headphones'))
  })
  await page.getByRole('button', { name: 'Save post', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not update this bookmark')
  await expect(page.getByRole('button', { name: 'Save post', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await page.goto('/saved-posts')
  await expect(page.getByRole('heading', { name: 'Keep a possible match for later' })).toBeVisible()
})
