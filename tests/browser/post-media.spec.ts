import { test, expect } from '@playwright/test'

test('post image selection validates, previews, replaces and removes locally', async ({ page }) => {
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
  await expect(page.getByText('Choose a JPG, PNG, or WebP image.')).toBeVisible()
  await picker.setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) })
  await expect(page.getByText('Choose an image larger than 0 bytes and no larger than 5 MB.')).toBeVisible()
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64')
  await picker.setInputFiles({ name: 'item.png', mimeType: 'image/png', buffer: png })
  const preview = page.getByAltText('Selected item preview')
  await expect(preview).toBeVisible()
  const originalUrl = await preview.getAttribute('src')
  await picker.setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByText('replacement.png', { exact: true })).toBeVisible()
  await expect(preview).not.toHaveAttribute('src', originalUrl!)
  await page.getByRole('button', { name: 'Remove attachment', exact: true }).click()
  await expect(preview).toHaveCount(0)
  await expect(picker).toHaveValue('')
  await picker.setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: png })
  await expect(preview).toBeVisible()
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
  await page.getByLabel('Image or video (optional)').setInputFiles({ name: 'bag.png', mimeType: 'image/png', buffer: png })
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
  await page.getByRole('button', { name: 'Create post', exact: true }).click()
  await expect(page.getByText('Your submission is kept unchanged', { exact: false })).toBeVisible()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByRole('button', { name: 'Create post', exact: true }).click()
  await expect(page.getByText('Your post is live in your community.', { exact: false })).toBeVisible()
  expect(calls).toBe(2)
  await page.getByRole('link', { name: 'View your post' }).click()
  await expect(page.getByAltText('Media integration backpack', { exact: true })).toBeVisible()
  await page.reload()
  const image = page.getByAltText('Media integration backpack', { exact: true })
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0)
})
