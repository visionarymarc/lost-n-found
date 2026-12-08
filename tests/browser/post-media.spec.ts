import { test, expect } from '@playwright/test'

test('post image selection validates, previews, appends and removes locally', async ({ page }) => {
  let storageRequests = 0
  page.on('request', (request) => {
    if (request.url().includes(':9199') || request.url().includes('firebasestorage.googleapis.com')) storageRequests++
  })
  await page.route(/\/(listPostOrganizations|listPosts|getPost|getPostCounts|setPostResolved)$/, (route) => route.abort())
  await page.goto('/report/new')
  await page.getByLabel('Email address', { exact: true }).fill('alice@example.test')
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  const picker = page.getByLabel('Image or video (optional)')
  await expect(picker).toBeVisible()
  await picker.setInputFiles({ name: 'bad.txt', mimeType: 'text/plain', buffer: Buffer.from('bad') })
  await expect(page.getByText('Choose a JPG, PNG, or WebP image.', { exact: false })).toBeVisible()
  await picker.setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) })
  await expect(page.getByText('Choose an image larger than 0 bytes and no larger than 5 MB.', { exact: false })).toBeVisible()
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64')
  await picker.setInputFiles({ name: 'item.png', mimeType: 'image/png', buffer: png })
  const preview = page.getByAltText('Selected item preview')
  await expect(preview).toBeVisible()
  const originalUrl = await preview.getAttribute('src')
  await picker.setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByText('replacement.png', { exact: true })).toBeVisible()
  await expect(preview).toHaveCount(2)
  await expect(preview.first()).toHaveAttribute('src', originalUrl!)
  await page.getByRole('button', { name: 'Remove item.png' }).click()
  await page.getByRole('button', { name: 'Remove replacement.png', exact: true }).click()
  await expect(preview).toHaveCount(0)
  await expect(picker).toHaveValue('')
  await picker.setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: png })
  await expect(preview).toBeVisible()
  await picker.setInputFiles(Array.from({ length: 5 }, (_, i) =>
    ({ name: `extra-${i}.png`, mimeType: 'image/png', buffer: png })))
  await expect(preview).toHaveCount(5)
  await expect(page.getByRole('alert')).toContainText('Choose at most 5 attachments')
  expect(storageRequests).toBe(0)
})


test('upload, save, refresh and recover a lost submission response without duplicates', async ({ page }) => {
  await page.route(/\/(listPostOrganizations|listPosts|getPost|getPostCounts|setPostResolved)$/, (route) => route.abort())
  await page.goto('/report/new')
  await page.getByLabel('Email address', { exact: true }).fill('alice@example.test')
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.getByLabel('Organization', { exact: true })).toHaveValue('campus')
  await page.getByLabel('Item title').fill('Media integration backpack')
  await page.getByLabel('Description', { exact: true }).fill('A blue bag for media integration testing.')
  await page.getByLabel('Category', { exact: true }).selectOption('bags')
  await page.getByLabel('Last seen location').fill('Library')
  await page.getByLabel('Date & time lost').fill('2026-01-01T12:00')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64')
  await page.getByLabel('Image or video (optional)').setInputFiles(['bag.png', 'inside.png'].map(name => ({ name, mimeType: 'image/png', buffer: png })))
  let lostResponse = false
  let calls = 0
  await page.route('**/us-central1/createPost', async (route) => {
    calls++
    const response = await route.fetch()
    if (!lostResponse) {
      lostResponse = true
      await route.abort('failed')
    } else await route.fulfill({ response })
  })
  // Reject the second file's metadata read once, after the first upload.
  const storagePaths = new Set<string>()
  let rejectedFile = false
  await page.route('**/*:9199/**', async route => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname)
    if (route.request().method() === 'GET' && path.includes('/o/post-media/')) {
      storagePaths.add(path)
      if (storagePaths.size === 2 && !rejectedFile) {
        rejectedFile = true
        await route.fulfill({ status: 403, contentType: 'application/json', body: '{"error":{"code":403}}' })
        return
      }
    }
    await route.continue()
  })
  const submit = page.getByRole('button', { name: 'Create post', exact: true })
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('An attachment could not be uploaded')
  expect(calls).toBe(0)
  await submit.click()
  await expect(page.getByText('Your submission is kept unchanged', { exact: false })).toBeVisible()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByRole('button', { name: 'Create post', exact: true }).click()
  await expect(page.getByText('Your post is live in your community.', { exact: false })).toBeVisible()
  expect(calls).toBe(2)
  await page.getByRole('link', { name: 'View your post' }).click()
  await expect(page.getByAltText('Media integration backpack', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Enlarge image of Media integration backpack' }).click()
  const viewer = page.getByRole('dialog')
  await expect(viewer).toContainText('1 / 2')
  await viewer.getByRole('button', { name: 'Next attachment' }).click()
  await expect(viewer).toContainText('2 / 2')
  await page.keyboard.press('ArrowLeft')
  await expect(viewer).toContainText('1 / 2')
  await page.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  await page.reload()
  const image = page.getByAltText('Media integration backpack', { exact: true })
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0)
})
