import { test, expect, type Page } from '@playwright/test'

async function login(
  page: Page,
  email = 'alice@example.test',
  path = '/loggedin',
) {
  await page.goto(path)
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Log in', exact: true })
    .click()
  await expect(page).toHaveURL(
    new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
  )
}

test('public pages, login return path, password reset UI, and mobile navigation', async ({
  page,
}, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Campus lost & found.',
  )
  await expect(page).toHaveTitle(/Lost&Found/)
  await page.screenshot({
    path: testInfo.outputPath('landing-desktop.png'),
    fullPage: true,
  })
  await page.goto('/messages')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole('button', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page
    .getByLabel('Email address', { exact: true })
    .fill('alice@example.test')
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Log in', exact: true })
    .click()
  await expect(page).toHaveURL(/\/messages$/)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'User menu', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Profile settings' }).click()
  await expect(
    page.getByRole('heading', { name: 'My profile', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Alice Demo', exact: true }),
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy()
  await page.screenshot({
    path: testInfo.outputPath('profile-mobile.png'),
    fullPage: true,
  })
  expect(errors).toEqual([])
})

test('profile edits and a real photo persist; invalid uploads and cancelled edits are handled', async ({
  page,
}, testInfo) => {
  await login(page, 'alice@example.test', '/profile')
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Display name').fill('Alice Explorer')
  await dialog
    .getByLabel('About you', { exact: false })
    .fill('Helping good things find their way home.')
  await dialog
    .getByLabel('School', { exact: true })
    .fill('Farmingdale State College')
  await dialog.getByLabel('Workplace', { exact: true }).fill('Campus Library')
  await dialog.getByLabel('Location', { exact: true }).fill('Farmingdale, NY')
  await page
    .locator('#profile-photo')
    .setInputFiles({
      name: 'bad.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an image'),
    })
  await expect(dialog.getByRole('alert')).toContainText('Choose a JPG')
  await page
    .locator('#profile-photo')
    .setInputFiles({
      name: 'avatar.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM1kAAAAASUVORK5CYII=',
        'base64',
      ),
    })
  await expect(
    dialog.getByRole('button', { name: 'Remove photo' }),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Your profile has been saved.' }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Alice Explorer', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('Helping good things find their way home.', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('Farmingdale State College', { exact: true }),
  ).toBeVisible()
  await expect(page.locator('.profile-avatar-wrap img')).toHaveAttribute(
    'src',
    /^data:image\/webp;base64,/,
  )
  await page.screenshot({
    path: testInfo.outputPath('profile-desktop.png'),
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Edit profile', exact: true }).click()
  await page.getByLabel('Display name').fill('Unsaved change')
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Alice Explorer', exact: true }),
  ).toBeVisible()
})

test('create a post, find it using the Discover author filter, and resolve/reopen it', async ({
  page,
}) => {
  const title = `Browser check backpack ${Date.now()}`
  await login(page, 'alice@example.test', '/report/new')
  await page.getByRole('radio', { name: 'I found something' }).click()
  await expect(
    page.getByRole('radio', { name: 'I found something' }),
  ).toBeChecked()
  await expect(page.getByLabel('Organization', { exact: true })).toHaveValue(
    'campus',
  )
  await page.getByLabel('Item title').fill(title)
  await page
    .getByLabel('Description', { exact: true })
    .fill(
      'Found after class. Describe the small keyring to confirm this belongs to you.',
    )
  await page.getByLabel('Category', { exact: true }).selectOption('bags')
  await page.getByLabel('Found location').fill('Library entrance')
  await page.getByLabel('Date found').fill('2026-01-01')
  await page.getByRole('button', { name: 'Create post', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Your post is live')
  await page.getByRole('link', { name: 'View your post' }).click()
  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Mark resolved', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Mark resolved', exact: true })
    .click()
  await expect(page.locator('.status-badge')).toHaveText('Resolved')
  await page.getByRole('button', { name: 'Reopen post', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Reopen post', exact: true })
    .click()
  await expect(page.locator('.status-badge')).toHaveText('Found item')
  await page.goto('/loggedin')
  await page.getByLabel('Filter by author').selectOption('mine')
  await page
    .getByRole('searchbox', { name: 'Search your loaded posts' })
    .fill(title)
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('article')).toContainText(title)
  await page.getByLabel('Filter by status').selectOption('resolved')
  await expect(
    page.getByRole('heading', { name: 'No matches just yet' }),
  ).toBeVisible()
})

test('two members exchange real messages, with history after reload', async ({
  browser,
}, testInfo) => {
  const aliceContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  })
  const bobContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  })
  const alice = await aliceContext.newPage()
  const bob = await bobContext.newPage()
  try {
    await login(alice, 'alice@example.test', '/items/campus/demo-headphones')
    await alice.getByRole('button', { name: 'Message about this item' }).click()
    await expect(alice).toHaveURL(/\/messages\/[a-f0-9]+$/)
    await alice
      .getByLabel('Your message', { exact: true })
      .fill('Hello! I think those headphones may be mine.')
    await alice
      .getByRole('button', { name: 'Send message', exact: true })
      .click()
    await expect(
      alice.getByText('Hello! I think those headphones may be mine.', {
        exact: true,
      }),
    ).toBeVisible()
    await login(bob, 'bob@example.test', '/messages')
    await bob
      .locator('.conversation-link')
      .filter({ hasText: 'Headphones looking for their person' })
      .click()
    await expect(
      bob.getByText('Hello! I think those headphones may be mine.', {
        exact: true,
      }),
    ).toBeVisible()
    await bob
      .getByLabel('Your message', { exact: true })
      .fill('Happy to help. Can you describe the case?')
    await bob.getByRole('button', { name: 'Send message', exact: true }).click()
    await expect(
      alice.getByText('Happy to help. Can you describe the case?', {
        exact: true,
      }),
    ).toBeVisible()
    await alice.reload()
    await expect(
      alice.getByText('Happy to help. Can you describe the case?', {
        exact: true,
      }),
    ).toBeVisible()
    await alice.screenshot({
      path: testInfo.outputPath('chats-desktop.png'),
      fullPage: true,
    })
    await bob.screenshot({
      path: testInfo.outputPath('chats-mobile.png'),
      fullPage: true,
    })
    expect(
      await bob.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy()
    await bob.getByRole('link', { name: 'Back to conversations' }).click()
    await expect(
      bob.getByRole('heading', { name: 'Inbox', exact: true }),
    ).toBeVisible()
  } finally {
    await aliceContext.close()
    await bobContext.close()
  }
})

test('an account without membership gets useful empty states and cannot open another community item', async ({
  page,
  request,
}) => {
  const email = `new-member-${Date.now()}@example.test`
  const response = await request.post(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key',
    { data: { email, password: 'LocalDemo123!', returnSecureToken: true } },
  )
  expect(response.ok()).toBeTruthy()
  await login(page, email)
  await expect(
    page.getByRole('heading', { name: 'Your community is waiting' }),
  ).toBeVisible()
  await page.goto('/items/campus/demo-headphones')
  await expect(
    page.getByRole('heading', { name: "This item isn't available" }),
  ).toBeVisible()
  await page.goto('/info')
  await expect(
    page.getByRole('heading', { name: "Let's get you connected" }),
  ).toBeVisible()
})
