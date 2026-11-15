import { test, expect, type Page } from '@playwright/test'
async function login(page: Page, email: string, path: string) {
  await page.goto(path)
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page).not.toHaveURL(/\/login$/)
}
test('two participants exchange messages and retry an uncertain send without duplication', async ({ page, browser }) => {
  await login(page, 'bob@example.test', '/items/campus/demo-keys')
  await page.getByRole('button', { name: 'Message about this item' }).click()
  await expect(page).toHaveURL(/\/messages\/[^/]+$/)
  const path = new URL(page.url()).pathname
  const otherContext = await browser.newContext({ baseURL: 'http://127.0.0.1:5174' })
  const other = await otherContext.newPage()
  try {
    await login(other, 'alice@example.test', path)
    let lost = false
    await page.route('**/us-central1/sendChatMessage', async route => {
      if (lost) return route.continue()
      lost = true
      await route.fetch()
      await route.abort('failed')
    })
    await page.getByLabel('Your message').fill('I found your keys near the library.')
    await page.getByRole('button', { name: 'Send message', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('could not be confirmed')
    await expect(page.getByLabel('Your message')).toBeDisabled()
    await page.getByRole('button', { name: 'Send message', exact: true }).click()
    await expect(page.getByLabel('Your message')).toHaveValue('')
    await expect(other.getByRole('log').getByText('I found your keys near the library.', { exact: true })).toHaveCount(1)
    await other.getByLabel('Your message').fill('Thank you! What color is the keychain?')
    await other.getByRole('button', { name: 'Send message', exact: true }).click()
    await expect(page.getByRole('log').getByText('Thank you! What color is the keychain?', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('log').getByText('I found your keys near the library.', { exact: true })).toHaveCount(1)
    await page.goto('/messages')
    await expect(page.getByRole('link').filter({ hasText: 'A little help finding my keys?' })).toBeVisible()
  } finally {
    await otherContext.close()
  }
})
