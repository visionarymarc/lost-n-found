import { test, expect, type Page } from '@playwright/test'

async function login(page: Page) {
  await page.goto('/loggedin')
  await page.getByLabel('Email address', { exact: true }).fill('alice@example.test')
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page).toHaveURL(/\/loggedin$/)
}

async function search(page: Page, text: string) {
  const input = page.getByRole('searchbox', { name: 'Search users, organizations, and items' })
  await input.fill(text)
  await input.press('Enter')
  await expect(page).toHaveURL((url) => url.pathname === '/search' && url.searchParams.get('q') === text.trim())
  await expect(page.getByRole('status').filter({ hasText: /\d+ results?/ })).toBeVisible()
}

test('theme follows system, persists an override, and sits between notifications and profile', async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const header = page.getByRole('banner')
  await expect(header.getByRole('button')).toHaveText(['Log in', 'Get started'])
  await expect(header.getByRole('link', { name: /profile|statistics/i })).toHaveCount(0)
  await expect(header.getByRole('switch')).toHaveCount(0)
  await page.setViewportSize({ width: 320, height: 740 })
  await expect(header.getByRole('button', { name: 'Log in', exact: true })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Get started' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await login(page)
  const toggle = page.getByRole('switch', { name: 'Night mode' })
  await expect(toggle).toBeChecked()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await toggle.click()
  await page.reload()
  await expect(toggle).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'User menu', exact: true })).toBeVisible()
  const bell = await page.getByRole('link', { name: 'Notifications', exact: true }).boundingBox()
  const theme = await toggle.boundingBox()
  const profile = await page.getByRole('button', { name: 'User menu', exact: true }).boundingBox()
  expect(bell!.x + bell!.width).toBeLessThanOrEqual(theme!.x)
  expect(theme!.x + theme!.width).toBeLessThanOrEqual(profile!.x)
  await toggle.focus()
  await page.keyboard.press('Space')
  await expect(toggle).toBeChecked()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(17, 24, 39)')
  await expect(page.locator('.post-card .button-secondary').first()).toHaveCSS('background-color', 'rgb(27, 37, 54)')
  await page.screenshot({ path: testInfo.outputPath('night-desktop.png'), fullPage: true, animations: 'disabled' })
  await page.getByRole('button', { name: 'User menu', exact: true }).click()
  await expect(page.getByRole('menu')).toHaveCSS('background-color', 'rgb(27, 37, 54)')
  await page.getByRole('menuitem', { name: 'My profile' }).click()
  await expect(toggle).toBeChecked()
  await page.reload()
  await expect(toggle).toBeChecked()
  await page.setViewportSize({ width: 320, height: 740 })
  await expect(page.getByRole('searchbox', { name: 'Search users, organizations, and items' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.screenshot({ path: testInfo.outputPath('night-mobile.png'), fullPage: true })
  await toggle.click()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(245, 246, 249)')
})

test('search finds users, organizations, and items with working destinations and filters', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await login(page)
  await search(page, '  bOB  ')
  await page.getByRole('link', { name: 'Bob Demo View shared items' }).click()
  await expect(page.getByRole('heading', { name: 'Bob Demo' })).toBeVisible()
  await page.getByRole('link', { name: /Headphones looking for their person/ }).click()
  await expect(page).toHaveURL(/\/items\/campus\/demo-headphones$/)
  // The URL changes before the lazy route replaces the previous page's header.
  await expect(page.getByRole('heading', { name: 'A little closer to home.', exact: true })).toBeVisible()
  await search(page, 'demo campus')
  await page.getByRole('button', { name: /^Organizations \d/ }).click()
  await expect(page.getByRole('heading', { name: 'Items', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Demo Campus Student Services Center' }).click()
  await expect(page).toHaveURL(/\/info\?organization=campus$/)
  await expect(page.getByRole('heading', { name: 'Demo Campus', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await search(page, 'HEADPHONES library')
  await expect(page.getByRole('link', { name: /Headphones looking for their person/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.screenshot({ path: testInfo.outputPath('search-mobile.png'), fullPage: true })
  await page.reload()
  await expect(page.getByRole('searchbox', { name: 'Search users, organizations, and items' })).toHaveValue('HEADPHONES library')
  await expect(page.getByRole('link', { name: /Headphones looking for their person/ })).toBeVisible()
  await search(page, '<unlikely & nonexistent>')
  await expect(page.getByRole('heading', { name: 'No matches just yet' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('searchbox', { name: 'Search users, organizations, and items' })).toHaveValue('HEADPHONES library')
  expect(errors).toEqual([])
})

test('theme still changes when browser storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem
    const set = Storage.prototype.setItem
    Storage.prototype.getItem = function (key) {
      if (key === 'lost-found-theme') throw new DOMException('Storage blocked', 'SecurityError')
      return get.call(this, key)
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'lost-found-theme') throw new DOMException('Storage blocked', 'SecurityError')
      set.call(this, key, value)
    }
  })
  await page.emulateMedia({ colorScheme: 'light' })
  await login(page)
  await page.getByRole('switch', { name: 'Night mode' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})
