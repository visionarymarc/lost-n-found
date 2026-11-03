import { test, expect, type Page } from '@playwright/test'

async function login(page: Page, email = 'alice@example.test') {
  await page.goto('/profile')
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your organizations' })).toBeVisible()
}

function statistic(page: Page, label: string) {
  return page.getByRole('region', { name: 'Your statistics' }).locator('dl > div').filter({ has: page.getByText(label, { exact: true }) }).locator('strong')
}

test('statistics use existing account data and never request profile collections', async ({ page }, testInfo) => {
  const requests: string[] = []
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (request.url().includes(':8080/')) {
      requests.push([...new URLSearchParams(request.postData() ?? '').values()].join(' '))
    }
  })
  await login(page)
  await expect(statistic(page, 'Total posts')).toHaveText('2')
  await expect(statistic(page, 'Active posts')).toHaveText('1')
  await expect(statistic(page, 'Resolved posts')).toHaveText('1')
  await expect(statistic(page, 'Organizations')).toHaveText('1')
  await expect(page.getByRole('region', { name: 'Your organizations' })).toContainText('Demo Campus')
  await expect(page.getByRole('region', { name: 'Your organizations' })).toContainText('2 posts · 1 resolved')
  const posts = page.getByRole('region', { name: 'Your posts' })
  await expect(posts.getByRole('article')).toHaveCount(2)
  await expect(posts.getByRole('heading', { level: 3 })).toHaveText(['A little help finding my keys?', 'Blue backpack, back where it belongs'])
  await expect(page.getByRole('button', { name: 'Edit profile' })).toHaveCount(0)
  await page.getByRole('button', { name: 'User menu', exact: true }).click()
  await expect(page.getByRole('menu')).toContainText('Alice Demo')
  await page.keyboard.press('Escape')
  expect(requests.join(' ')).toContain('/documents/users/')
  expect(requests.join(' ')).not.toMatch(/\/documents\/(?:profiles|public_profiles)\//)
  expect(errors).toEqual([])
  await expect(page.getByRole('main')).toHaveCSS('opacity', '1')
  await page.screenshot({ path: testInfo.outputPath('statistics-desktop.png'), fullPage: true, animations: 'disabled' })
  await page.setViewportSize({ width: 320, height: 740 })
  await page.getByRole('switch', { name: 'Night mode' }).check()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.screenshot({ path: testInfo.outputPath('statistics-mobile-night.png'), fullPage: true, animations: 'disabled' })
  await page.getByRole('link', { name: 'View Demo Campus', exact: true }).click()
  await expect(page).toHaveURL(/\/info\?organization=campus$/)
  await expect(page.getByRole('heading', { name: 'Demo Campus', exact: true })).toBeVisible()
})

test('new users have empty organizations and posts with zero statistics', async ({ page, request }) => {
  const email = `statistics-new-${Date.now()}@example.test`
  const response = await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key', {
    data: { email, password: 'LocalDemo123!', returnSecureToken: true },
  })
  expect(response.ok()).toBeTruthy()
  await login(page, email)
  await expect(statistic(page, 'Total posts')).toHaveText('0')
  await expect(statistic(page, 'Organizations')).toHaveText('0')
  await expect(page.getByRole('heading', { name: 'No organizations yet' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'No posts yet' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Explore organizations' })).toHaveAttribute('href', '/info')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('failed counts show an error instead of zero and can be retried', async ({ page }) => {
  let fail = true
  await page.route('**/*:runAggregationQuery?*', async (route) => {
    if (fail) await route.fulfill({
      status: 403, contentType: 'application/json',
      body: JSON.stringify({ error: { code: 403, status: 'PERMISSION_DENIED', message: 'Test denied count' } }),
    })
    else await route.continue()
  })
  await login(page)
  await expect(page.getByRole('alert')).toContainText('Your post statistics could not be loaded.')
  await expect(statistic(page, 'Total posts')).toHaveText('—')
  await expect(page.getByRole('region', { name: 'Your posts' }).getByRole('article')).toHaveCount(2)
  await expect(page.getByRole('link', { name: 'View Demo Campus', exact: true })).toBeVisible()
  fail = false
  await page.getByRole('button', { name: 'Retry statistics' }).click()
  await expect(statistic(page, 'Total posts')).toHaveText('2')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('all ten default pictures load; selection persists and cancelling keeps the saved picture', async ({ page }, testInfo) => {
  await login(page)
  await page.getByRole('button', { name: 'Change profile picture', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('radio')).toHaveCount(10)
  await expect.poll(() => dialog.locator('.picture-options img').evaluateAll((images) =>
    images.every((image) => (image as HTMLImageElement).naturalWidth > 0),
  )).toBeTruthy()
  await dialog.getByRole('radio', { name: 'Landscape 1', exact: true }).check()
  await expect(dialog.locator('.picture-preview img')).toHaveAttribute('src', '/avatars/avatar-01.svg')
  await expect(dialog).toHaveCSS('opacity', '1')
  await page.screenshot({ path: testInfo.outputPath('picture-picker-desktop.png'), animations: 'disabled' })
  await dialog.getByRole('button', { name: 'Save picture' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'Your profile picture has been updated.' })).toBeVisible()
  await page.reload()
  await expect(page.locator('.statistics-avatar-button img')).toHaveAttribute('src', '/avatars/avatar-01.svg')
  await expect(page.getByRole('button', { name: 'User menu', exact: true }).locator('img')).toHaveAttribute('src', '/avatars/avatar-01.svg')
  await page.setViewportSize({ width: 320, height: 740 })
  await page.getByRole('button', { name: 'Change profile picture' }).click()
  await dialog.getByRole('radio', { name: 'Landscape 2', exact: true }).check()
  await expect(dialog).toHaveCSS('opacity', '1')
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBeTruthy()
  await page.screenshot({ path: testInfo.outputPath('picture-picker-mobile.png'), animations: 'disabled' })
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.locator('.statistics-avatar-button img')).toHaveAttribute('src', '/avatars/avatar-01.svg')
})

test('custom uploads validate files, persist after reload, and update the header', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Change profile picture', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const upload = dialog.getByLabel('Upload a profile picture')
  await upload.setInputFiles({ name: 'bad.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') })
  await expect(dialog.getByRole('alert')).toContainText('Choose a JPG, PNG, or WebP')
  await upload.setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) })
  await expect(dialog.getByRole('alert')).toContainText('smaller than 5 MB')
  await upload.setInputFiles({ name: 'corrupt.png', mimeType: 'image/png', buffer: Buffer.from('not a real image') })
  await expect(dialog.getByRole('alert')).toContainText('This image could not be opened')
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 100
    canvas.height = 50
    const context = canvas.getContext('2d')!
    context.fillStyle = '#dd785f'
    context.fillRect(0, 0, 100, 50)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await upload.setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(dialog.locator('.picture-preview img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await expect.poll(() => dialog.locator('.picture-preview img').evaluate((image) =>
    [(image as HTMLImageElement).naturalWidth, (image as HTMLImageElement).naturalHeight],
  )).toEqual([320, 320])
  await dialog.getByRole('button', { name: 'Save picture' }).click()
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.statistics-avatar-button img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await expect(page.getByRole('button', { name: 'User menu', exact: true }).locator('img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
})
