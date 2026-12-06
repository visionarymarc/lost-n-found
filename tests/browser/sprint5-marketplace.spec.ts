import { test, expect, type Page } from '@playwright/test'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

async function login(page: Page, path: string, email: string) {
  await page.goto(path)
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page).toHaveURL(url => url.pathname === path.split('?')[0])
}

// Generate a playable, silent test clip locally; no external media or user data.
async function videoFixture(page: Page) {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 32
    const context = canvas.getContext('2d')!
    const stream = canvas.captureStream(12)
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' })
    const chunks: Blob[] = []
    recorder.ondataavailable = event => chunks.push(event.data)
    const done = new Promise<void>(resolve => { recorder.onstop = () => resolve() })
    recorder.start()
    for (const color of ['green', 'blue', 'white', 'green']) {
      context.fillStyle = color
      context.fillRect(0, 0, 32, 32)
      await new Promise(resolve => setTimeout(resolve, 120))
    }
    recorder.stop()
    await done
    stream.getTracks().forEach(track => track.stop())
    return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))
  })
  return { name: 'item.webm', mimeType: 'video/webm', buffer: Buffer.from(bytes) }
}

test('found report through marketplace notification, sold report and organization impact', async ({ page, browser, baseURL }) => {
  test.skip(process.env.SPRINT5_FULL_STACK !== '1', 'Run scripts/test-post-media.mjs with both repositories.')
  test.setTimeout(90000)
  expect(process.env.FIRESTORE_EMULATOR_HOST).toBe('127.0.0.1:8080')
  const app = initializeApp({ projectId: 'demo-lost-n-found' }, 'sprint-five-browser')
  const db = getFirestore(app)
  const buyer = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } })
  try {
    const impactRef = db.doc('organizations/campus/marketplace_stats/impact')
    const initialContributions = (await impactRef.get()).get('reported_contributions_minor') ?? 0
    await login(page, '/report/new', 'alice@example.test')
    await page.getByLabel('I found something').click()
    await expect(page.getByLabel('I found something')).toBeChecked()
    await page.getByLabel('Item title').fill('Gallery test camera')
    await page.getByLabel('Description', { exact: true }).fill('Camera and case found together in the library.')
    await page.getByLabel('Category', { exact: true }).selectOption('electronics')
    await page.getByLabel('Found location').fill('Library')
    await page.getByLabel('Date & time found').fill('2026-01-01T12:00')
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64')
    const attachments = [{ name: 'front.png', mimeType: 'image/png', buffer: png },
      await videoFixture(page), { name: 'case.png', mimeType: 'image/png', buffer: png }]
    await page.getByLabel('Image or video (optional)').setInputFiles(attachments)
    await page.getByRole('button', { name: 'Create post', exact: true }).click()
    await page.getByRole('link', { name: 'View your post' }).click()
    await expect(page).toHaveURL(/\/items\/campus\//)
    const itemPath = new URL(page.url()).pathname
    const postId = itemPath.split('/').at(-1)!
    const post = db.doc(`organizations/campus/posts/${postId}`)
    // Model 91 elapsed days only in the demo fixture, before subscriptions exist.
    await post.update({ creation_date: Timestamp.fromMillis(Date.now() - 91 * 86400000),
      marketplace_expires_at: Timestamp.fromMillis(Date.now() - 86400000) })
    await login(buyer, itemPath, 'bob@example.test')
    await buyer.getByRole('button', { name: 'Enlarge image of Gallery test camera' }).click()
    const viewer = buyer.getByRole('dialog')
    await viewer.getByRole('button', { name: 'Next attachment' }).click()
    await expect(viewer).toContainText('2 / 3')
    await viewer.locator('video').evaluate(async video => { await video.play() })
    await expect.poll(() => viewer.locator('video').evaluate(video => video.currentTime)).toBeGreaterThan(0)
    await buyer.keyboard.press('Escape')
    await buyer.getByRole('button', { name: 'Express Interest' }).click()
    await expect(buyer.getByRole('status').filter({ hasText: 'Interest saved' })).toBeVisible()
    await buyer.reload()
    await expect(buyer.getByRole('button', { name: 'Interested' })).toHaveAttribute('aria-pressed', 'true')
    await page.goto(`/marketplace/new/campus/${postId}`)
    await page.getByLabel('Listing type').selectOption('sale')
    await page.getByLabel(/I confirm this item/).check()
    await page.getByLabel(/I have read and agree/).check()
    await page.getByRole('button', { name: 'Create marketplace listing' }).click()
    const listingPath = `/marketplace/campus/${postId}`
    await expect(page).toHaveURL(url => url.pathname === listingPath)
    await buyer.goto('/notifications')
    await buyer.locator(`a[href="${listingPath}"]`).filter({ hasText: 'View marketplace listing' }).click()
    await expect(buyer).toHaveURL(url => url.pathname === listingPath)
    await expect(buyer.getByRole('button', { name: /Enlarge image/ })).toContainText('3 attachments')
    await page.getByRole('button', { name: 'Mark completed' }).click()
    await page.getByLabel('Sale amount (USD)').fill('42.50')
    await page.getByLabel('Charitable proceeds').selectOption('reported')
    await page.getByLabel('Contribution amount (USD)').fill('12.25')
    await page.getByLabel('Charity name (self-reported)').fill('Campus test charity')
    // Lose a committed response. Retry must recover the report and count it once.
    await page.route('**/us-central1/closeMarketplaceListing', async route => {
      await route.fetch()
      await route.abort('failed')
    }, { times: 1 })
    await page.getByRole('button', { name: 'Submit report and complete' }).click()
    await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
    await page.getByRole('button', { name: 'Submit report and complete' }).click()
    await expect(page.getByText('This listing is completed.', { exact: false })).toBeVisible()
    expect((await db.doc(`organizations/campus/marketplace_reports/${postId}`).get()).get('sale_amount_minor')).toBe(4250)
    await buyer.goto('/info?organization=campus')
    await expect(buyer.getByRole('heading', { name: 'Marketplace Impact' })).toBeVisible()
    const expected = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
      .format((initialContributions + 1225) / 100)
    await expect(buyer.getByText(expected, { exact: true })).toBeVisible()
  } finally {
    await buyer.close()
    await deleteApp(app)
  }
})
