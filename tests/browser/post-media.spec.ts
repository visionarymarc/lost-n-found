import { test, expect } from '@playwright/test'

test('post image selection validates, previews, replaces and removes locally', async ({ page }) => {
  let storageRequests = 0
  page.on('request', (request) => {
    if (request.url().includes(':9199') || request.url().includes('firebasestorage.googleapis.com')) storageRequests++
  })
  await page.goto('/report/new')
  await page.getByLabel('Email address', { exact: true }).fill('alice@example.test')
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  const picker = page.getByLabel('Item image (optional)')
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
  await page.getByRole('button', { name: 'Remove image', exact: true }).click()
  await expect(preview).toHaveCount(0)
  await expect(picker).toHaveValue('')
  await picker.setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: png })
  await expect(preview).toBeVisible()
  expect(storageRequests).toBe(0)
})
