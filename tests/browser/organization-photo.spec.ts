import { test as base, expect, type Page } from '@playwright/test'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, setDoc } from 'firebase/firestore'

const test = base.extend<{ community: { id: string; adminEmail: string; memberEmail: string } }>({
  community: async ({ request }, use) => {
    const id = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const accounts = []
    for (const role of ['Administrator', 'User']) {
      const email = `${role.toLowerCase()}-${id}@example.test`
      const response = await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key', {
        data: { email, password: 'LocalDemo123!', returnSecureToken: true },
      })
      expect(response.ok()).toBeTruthy()
      const { localId: uid, idToken } = await response.json()
      accounts.push({ uid, email, role, idToken })
    }
    const env = await initializeTestEnvironment({ projectId: 'demo-lost-n-found', firestore: { host: '127.0.0.1', port: 8080 } })
    try {
      await env.withSecurityRulesDisabled(async context => {
        const db = context.firestore()
        await setDoc(doc(db, 'organizations', id), { organization_name: 'Photo Test Campus', organization_email: 'team@example.test', allow_external_email: true })
        for (const account of accounts) {
          await setDoc(doc(db, 'users', account.uid), { first_name: 'Photo', last_name: account.role, email: account.email })
          await setDoc(doc(db, `organizations/${id}/organization_members`, account.uid), {
            user_id: account.uid, first_name: 'Photo', last_name: account.role, active: true, role: account.role,
          })
        }
      })
      await use({ id, adminEmail: accounts[0].email, memberEmail: accounts[1].email })
    } finally {
      await env.withSecurityRulesDisabled(async context => {
        const db = context.firestore()
        for (const account of accounts) {
          await deleteDoc(doc(db, `organizations/${id}/organization_members`, account.uid))
          await deleteDoc(doc(db, 'users', account.uid))
        }
        await deleteDoc(doc(db, 'organizations', id))
      })
      for (const account of accounts) await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:delete?key=demo-api-key', { data: { idToken: account.idToken } })
      await env.cleanup()
    }
  },
})

async function login(page: Page, email: string, path: string) {
  await page.goto(path)
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${path}$`))
}

test('organization administrator uploads a logo; members see it; replacement, cancel, and removal persist', async ({ page, browser, community }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await login(page, community.adminEmail, `/organization-management/${community.id}`)
  const editor = page.getByRole('region', { name: 'Organization photo', exact: true })
  const input = editor.getByLabel('Upload organization photo')
  await expect(editor.getByRole('button', { name: 'Upload photo' })).toBeEnabled()
  await input.setInputFiles({ name: 'bad.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') })
  await expect(editor.getByRole('alert')).toContainText('Choose a JPG')
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 240; canvas.height = 120
    const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#315c75'; ctx.fillRect(0, 0, 240, 120)
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px sans-serif'; ctx.fillText('CAMPUS', 24, 74)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await input.setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(editor.getByRole('img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await editor.getByRole('button', { name: 'Save photo', exact: true }).click()
  await expect(editor.getByRole('status')).toHaveText('Organization photo saved.')
  await page.reload()
  await expect(editor.getByRole('img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
  const initialPhoto = await editor.getByRole('img').getAttribute('src')
  const replacement = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 120; canvas.height = 240
    const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#589274'; ctx.fillRect(0, 0, 120, 240)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await input.setInputFiles({ name: 'new-logo.png', mimeType: 'image/png', buffer: Buffer.from(replacement, 'base64') })
  await expect(editor.getByRole('img')).not.toHaveAttribute('src', initialPhoto!)
  await editor.getByRole('button', { name: 'Save photo', exact: true }).click()
  await expect(editor.getByRole('status')).toHaveText('Organization photo saved.')
  const savedPhoto = await editor.getByRole('img').getAttribute('src')
  await editor.getByRole('button', { name: 'Remove photo', exact: true }).click()
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(editor.getByRole('img')).toHaveAttribute('src', savedPhoto!)
  await page.setViewportSize({ width: 390, height: 844 })
  await editor.scrollIntoViewIfNeeded()
  expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy()
  await page.screenshot({ path: testInfo.outputPath('organization-photo-mobile.png'), animations: 'disabled' })

  const memberContext = await browser.newContext()
  try {
    const member = await memberContext.newPage()
    await login(member, community.memberEmail, '/info')
    await expect(member.getByRole('img', { name: 'Photo Test Campus logo' })).toHaveAttribute('src', savedPhoto!)
    await member.goto('/search?q=Photo%20Test%20Campus')
    await expect(member.getByRole('img', { name: 'Photo Test Campus logo' })).toHaveAttribute('src', savedPhoto!)
    await member.goto('/profile')
    await member.getByRole('button', { name: /Communities/ }).click()
    await expect(member.getByRole('img', { name: 'Photo Test Campus logo' })).toHaveAttribute('src', savedPhoto!)
    await member.goto(`/organization-management/${community.id}`)
    await expect(member.getByText('This page does not exist or you do not have access.')).toBeVisible()
    await expect(member.getByRole('region', { name: 'Organization photo' })).toHaveCount(0)
    await editor.getByRole('button', { name: 'Remove photo', exact: true }).click()
    await editor.getByRole('button', { name: 'Save photo', exact: true }).click()
    await expect(editor.getByRole('status')).toHaveText('Organization photo saved.')
    await page.reload()
    await expect(editor.getByRole('button', { name: 'Upload photo' })).toBeEnabled()
    await expect(editor.getByRole('img')).toHaveCount(0)
    await member.goto('/info')
    await expect(member.getByRole('heading', { name: 'Photo Test Campus' })).toBeVisible()
    await expect(member.getByRole('img', { name: 'Photo Test Campus logo' })).toHaveCount(0)
  } finally { await memberContext.close() }
})
