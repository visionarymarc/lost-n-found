import { test, expect, type Page } from '@playwright/test'

async function login(page: Page, path = '/loggedin') {
  await page.goto(path)
  await page.getByLabel('Email address', { exact: true }).fill('alice@example.test')
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page.getByRole('main').getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${path}$`))
}

test('landing example filters, native navigation, and mobile layout work', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Campus\s*lost & found\./)
  const board = page.getByRole('region', { name: 'Example lost and found listings' })
  await board.getByRole('button', { name: 'Found', exact: true }).click()
  await expect(board.getByRole('article')).toHaveCount(2)
  await expect(board.getByRole('article').filter({ hasText: 'Blue backpack' })).toBeVisible()
  await expect(board.getByRole('article').filter({ hasText: 'House keys' })).toHaveCount(0)
  await board.getByRole('button', { name: 'Lost', exact: true }).click()
  await expect(board.getByRole('article').filter({ hasText: 'Favorite sweater' })).toBeVisible()
  await board.getByRole('button', { name: 'All items', exact: true }).click()
  await page.screenshot({ path: testInfo.outputPath('landing-desktop.png'), animations: 'disabled' })
  await page.getByRole('link', { name: 'How it works', exact: true }).click()
  await expect(page).toHaveURL(/#how-it-works$/)
  await expect(page.getByRole('heading', { name: 'How it works', exact: true })).toBeInViewport()
  await page.getByRole('link', { name: 'Register organization', exact: true }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('link', { name: 'Register organization', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.getByRole('switch', { name: 'Night mode' }).check()
  await board.scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('landing-mobile-night.png'), fullPage: true, animations: 'disabled' })
  expect(errors).toEqual([])
})

test('the settled landing page stops scheduling animation frames and leaves wheel events native', async ({ page }) => {
  await page.addInitScript(() => {
    const activity = { frames: 0, wheelEvents: 0, preventedWheelEvents: 0 }
    Object.assign(window, { animationActivity: activity })
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (callback) => raf((time) => {
      activity.frames++
      callback(time)
    })
    window.addEventListener('wheel', (event) => {
      setTimeout(() => {
        activity.wheelEvents++
        if (event.defaultPrevented) activity.preventedWheelEvents++
      }, 0)
    }, { passive: true })
  })
  const activity = () => page.evaluate(() => (window as typeof window & {
    animationActivity: { frames: number; wheelEvents: number; preventedWheelEvents: number }
  }).animationActivity)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Let the finite entrance animations finish before measuring idle work.
  await page.waitForTimeout(1500)
  const before = await activity()
  await page.waitForTimeout(500)
  expect((await activity()).frames - before.frames).toBeLessThan(5)
  await page.mouse.move(700, 400)
  await page.mouse.wheel(0, 600)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500)
  await expect.poll(async () => (await activity()).wheelEvents).toBe(1)
  expect((await activity()).preventedWheelEvents).toBe(0)
})

test('search shortcut, modal scroll containment, and mobile dock preserve navigation', async ({ page }, testInfo) => {
  await login(page, '/profile')
  await expect(page.getByRole('searchbox', { name: 'Search users, organizations, and items' })).toBeVisible()
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('searchbox', { name: 'Search users, organizations, and items' })).toBeFocused()
  await page.setViewportSize({ width: 390, height: 700 })
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  const before = await page.evaluate(() => scrollY)
  await dialog.hover()
  await page.mouse.wheel(0, 400)
  await expect.poll(async () => dialog.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  expect(await page.evaluate(() => scrollY)).toBe(before)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Lost and Found home' }).click()
  await expect(page).toHaveURL(/\/loggedin$/)
  const navigation = page.getByRole('navigation', { name: 'Mobile navigation' })
  await expect(navigation).toBeVisible()
  await navigation.getByRole('link', { name: 'Chats', exact: true }).click()
  await expect(page).toHaveURL(/\/messages$/)
  await navigation.getByRole('link', { name: 'Discover', exact: true }).click()
  await expect(page).toHaveURL(/\/loggedin$/)
  await page.getByRole('switch', { name: 'Night mode' }).check()
  await expect(page.locator('.post-card').first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.screenshot({ path: testInfo.outputPath('modern-discover-mobile-night.png'), animations: 'disabled' })
})
