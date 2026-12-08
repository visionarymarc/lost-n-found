import { test as base, expect, type Page } from '@playwright/test'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, setDoc } from 'firebase/firestore'
import { emptyProfile } from '../../lostnfound-website/src/services/profiles'

const test = base.extend<{ account: { email: string; uid: string } }>({
  account: async ({ request }, use) => {
    const email = `profile-${crypto.randomUUID()}@example.test`
    const response = await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key', {
      data: { email, password: 'LocalDemo123!', returnSecureToken: true },
    })
    expect(response.ok()).toBeTruthy()
    const { localId: uid, idToken } = await response.json()
    const env = await initializeTestEnvironment({ projectId: 'demo-lost-n-found', firestore: { host: '127.0.0.1', port: 8080 } })
    try {
      await env.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore()
        await setDoc(doc(db, 'users', uid), { first_name: 'Profile', last_name: 'Tester', email })
        await setDoc(doc(db, 'profiles', uid), { ...emptyProfile, displayName: 'Profile Tester', bio: 'A private introduction.', school: 'Original School', updatedAt: new Date() })
        await setDoc(doc(db, 'public_profiles', uid), { displayName: 'Profile Tester', photoURL: '', updatedAt: new Date() })
      })
      await use({ email, uid })
    } finally {
      await env.withSecurityRulesDisabled(async (context) => {
        for (const collection of ['users', 'profiles', 'public_profiles']) await deleteDoc(doc(context.firestore(), collection, uid))
      })
      await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:delete?key=demo-api-key', { data: { idToken } })
      await env.cleanup()
    }
  },
})

async function login(page: Page, email: string) {
  await page.goto('/profile')
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Profile Tester', exact: true })).toBeVisible()
}

async function sampleImage(page: Page) {
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 320
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createLinearGradient(0, 0, 640, 320)
    gradient.addColorStop(0, '#f1b983'); gradient.addColorStop(1, '#426d99')
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 640, 320)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  return { name: 'my-photo.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}

test('one editor saves uploaded banner, photo, lighting, and details across tabs and reloads', async ({ page, context, account }, testInfo) => {
  await login(page, account.email)
  await expect(page.getByRole('button', { name: 'Edit profile', exact: true })).toHaveCount(1)
  const other = await context.newPage()
  await other.goto('/profile')
  await expect(other.getByRole('heading', { name: 'Profile Tester', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const originalLighting = await page.locator('body').evaluate(el => getComputedStyle(el).backgroundImage)
  const originalSurface = await page.locator('.app-header').evaluate(el => getComputedStyle(el).backgroundColor)
  await expect(dialog.getByRole('tab')).toHaveCount(0)
  const photo = await sampleImage(page)
  await page.locator('#profile-banner').setInputFiles(photo)
  await expect(dialog.getByRole('img', { name: 'Your profile banner' })).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await page.locator('#profile-photo').setInputFiles(photo)
  await expect(dialog.getByRole('button', { name: 'Remove photo', exact: true })).toBeVisible()
  await dialog.getByLabel('Website ambient lighting').fill('#bb7799')
  await expect(page.locator('html')).toHaveCSS('--ambient-color', '#bb7799')
  await expect(page.locator('body')).not.toHaveCSS('background-image', originalLighting)
  await expect(page.locator('.app-header')).not.toHaveCSS('background-color', originalSurface)
  await expect(dialog.locator('.profile-banner')).toHaveCSS('background-image', 'none')
  await expect(dialog.getByRole('img', { name: 'Your profile banner' })).toHaveCSS('filter', 'none')
  await dialog.getByLabel('Display name', { exact: true }).fill('Sam Explorer')
  await dialog.getByLabel('About you').fill('A private story about art and adventure.')
  await dialog.getByLabel('School', { exact: true }).fill('Farmingdale State College')
  await dialog.getByLabel('Workplace', { exact: true }).fill('Design studio')
  await dialog.getByLabel('Location', { exact: true }).fill('New York')
  await page.screenshot({ path: testInfo.outputPath('profile-editor.png'), animations: 'disabled' })
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(other.getByRole('heading', { name: 'Sam Explorer' })).toBeVisible()
  await expect(other.getByRole('img', { name: 'Your profile banner' })).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sam Explorer' })).toBeVisible()
  await expect(page.getByText('A private story about art and adventure.', { exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('--ambient-color', '#bb7799')
  await expect(page.getByRole('img', { name: 'Your profile banner' })).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await expect(page.locator('.profile-avatar-wrap img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await expect(page.getByRole('button', { name: 'User menu', exact: true }).locator('img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await page.screenshot({ path: testInfo.outputPath('profile-uploaded-images.png'), fullPage: true, animations: 'disabled' })
  const button = page.getByRole('button', { name: 'User menu', exact: true })
  await button.hover()
  const frame = await button.boundingBox()
  const avatar = await button.locator('.avatar').boundingBox()
  expect(frame!.width).toBe(40)
  expect(frame!.height).toBe(40)
  expect(avatar).toEqual(frame)
  for (const route of ['/account', '/messages', '/help']) {
    await page.goto(route)
    await expect(page.locator('html')).toHaveCSS('--ambient-color', '#bb7799')
    await expect(page.locator('body')).not.toHaveCSS('background-image', originalLighting)
    await expect(page.locator('.app-header')).not.toHaveCSS('background-color', originalSurface)
  }
  await page.getByRole('button', { name: 'User menu', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Log out', exact: true }).click()
  await expect(page.locator('html')).toHaveCSS('--ambient-color', emptyProfile.ambientColor)
})

test('cancel discards banner and lighting edits; removing saved images persists', async ({ page, account }) => {
  await login(page, account.email)
  const photo = await sampleImage(page)
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await page.locator('#profile-banner').setInputFiles(photo)
  await dialog.getByLabel('Website ambient lighting').fill('#883344')
  page.once('dialog', (prompt) => prompt.dismiss())
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  page.once('dialog', (prompt) => prompt.accept())
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.getByRole('img', { name: 'Your profile banner' })).toHaveCount(0)
  await expect(page.locator('html')).toHaveCSS('--ambient-color', emptyProfile.ambientColor)
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  await page.locator('#profile-banner').setInputFiles(photo)
  await expect(dialog.getByRole('button', { name: 'Remove banner' })).toBeVisible()
  await page.locator('#profile-photo').setInputFiles(photo)
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).not.toBeVisible()
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  await dialog.getByRole('button', { name: 'Remove banner' }).click()
  await dialog.getByRole('button', { name: 'Remove photo' }).click()
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).not.toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Profile Tester', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Your profile banner' })).toHaveCount(0)
  await expect(page.locator('.profile-avatar-wrap img')).toHaveCount(0)
})

test('invalid image uploads and offline mode preserve the draft', async ({ page, context, account }) => {
  await login(page, account.email)
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Display name').fill('Offline draft')
  await page.locator('#profile-photo').setInputFiles({ name: 'bad.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') })
  await expect(dialog.getByRole('alert')).toContainText('Choose a JPG')
  await page.locator('#profile-banner').setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) })
  await expect(dialog.getByRole('alert')).toContainText('smaller than 5 MB')
  await page.locator('#profile-banner').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('broken') })
  await expect(dialog.getByRole('alert')).toContainText('could not be opened')
  await context.setOffline(true)
  await expect(dialog.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  await expect(dialog.getByLabel('Display name')).toHaveValue('Offline draft')
  await context.setOffline(false)
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).not.toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Offline draft' })).toBeVisible()
})

test('mobile and night mode fit, and an empty name cannot save', async ({ page, account }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await login(page, account.email)
  await page.getByRole('switch', { name: 'Night mode' }).check()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await expect(page.getByRole('button', { name: 'Edit profile', exact: true })).toHaveCount(1)
  await page.screenshot({ path: testInfo.outputPath('profile-mobile-night.png'), fullPage: true })
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  const dialog = page.getByRole('dialog')
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBeTruthy()
  await dialog.getByLabel('Display name').fill('   ')
  await expect(dialog.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  await dialog.getByLabel('Display name').fill('Mobile profile')
  await dialog.getByLabel('Website ambient lighting').fill('#778899')
  const saveBounds = await dialog.getByRole('button', { name: 'Save changes' }).boundingBox()
  const dialogBounds = await dialog.boundingBox()
  expect(saveBounds!.y + saveBounds!.height).toBeLessThanOrEqual(dialogBounds!.y + dialogBounds!.height)
  await page.screenshot({ path: testInfo.outputPath('profile-editor-mobile-night.png'), fullPage: true })
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mobile profile' })).toBeVisible()
})
