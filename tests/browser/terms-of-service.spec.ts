import { test, expect } from '@playwright/test'

for (const path of ['/signup', '/org-signup']) {
  test(`${path}: explicit agreement, handler guard, and accessible dialog`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path)
    const agreement = page.getByRole('checkbox', { name: 'I have read and agree to the Terms of Service.' })
    const submit = page.getByRole('button', { name: path === '/signup' ? 'Create Account' : 'Sign Up', exact: true })
    await expect(agreement).not.toBeChecked()
    await expect(submit).toBeDisabled()
    if (path === '/org-signup') {
      await page.getByLabel('Organization name', { exact: true }).fill('Demo College')
      await page.getByLabel('Organization email / domain').fill('office@example.test')
      await page.getByLabel('Organization phone number').fill('6315551234')
      await page.getByLabel('Office Room Location').fill('Room 123')
      await page.getByLabel('Administrator email', { exact: true }).fill('jane@example.test')
    } else {
      await page.getByLabel('Email address', { exact: true }).fill('jane@example.test')
    }
    await page.getByLabel('First name', { exact: true }).fill('Jane')
    await page.getByLabel('Last name', { exact: true }).fill('Smith')
    await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!')
    await page.getByLabel('Confirm password').fill('LocalDemo123!')
    await page.locator('form').evaluate(form => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    await expect(page.getByRole('alert')).toContainText('Please agree to the Terms of Service')
    await agreement.check()
    await expect(submit).toBeEnabled()
    await agreement.uncheck()
    await expect(submit).toBeDisabled()

    const opener = page.getByRole('button', { name: 'Read Terms of Service', exact: true })
    for (const mobile of [false, true]) {
      await page.setViewportSize(mobile ? { width: 390, height: 740 } : { width: 1440, height: 1000 })
      for (const theme of ['light', 'dark']) {
        await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme)
        await opener.focus()
        await page.keyboard.press('Enter')
        const dialog = page.getByRole('dialog', { name: 'Terms of Service', exact: true })
        await expect(dialog).toBeVisible()
        await expect(dialog.getByRole('listitem')).toHaveCount(10)
        await expect(dialog).toContainText('Version 1.0')
        await expect(dialog).toContainText('TOS-10 — No System Abuse')
        await expect(page.getByRole('button', { name: 'Close dialog' })).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(dialog.getByRole('button', { name: 'Done' })).toBeFocused()
        await page.screenshot({ animations: 'disabled', path: testInfo.outputPath(`${mobile ? 'mobile' : 'desktop'}-${theme}.png`) })
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
        await page.keyboard.press('Escape')
        await expect(dialog).toHaveCount(0)
        await expect(opener).toBeFocused()
        await expect(agreement).not.toBeChecked()
        await expect(page.getByLabel('First name', { exact: true })).toHaveValue('Jane')
      }
    }
    for (const name of ['Done', 'Close dialog']) {
      await opener.click()
      await page.getByRole('dialog').getByRole('button', { name, exact: true }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(agreement).not.toBeChecked()
    }
  })
}

// Exercise the real transfer page with local service doubles; no Firebase writes.
test('transfer requires both agreements, guards submission, and resets per item', async ({ page }) => {
  await page.route('**/src/context/auth.ts', route => route.fulfill({ contentType: 'text/javascript', body: `export const useAuth = () => ({user: {uid: 'alice'}})` }))
  await page.route('**/src/firebase/config.ts', route => route.fulfill({ contentType: 'text/javascript', body: 'export const db = {}' }))
  await page.route('**/src/components/AppShell.tsx', route => route.fulfill({ contentType: 'text/javascript', body: 'export default function AppShell({children}) { return children }' }))
  await page.route('**/src/services/posts.ts', route => route.fulfill({ contentType: 'text/javascript', body: `
    export const createPostService = () => ({ getPost: async (org, id) => ({
      author_id: id === 'other' ? 'bob' : 'alice', item_type: 'found', item_category: 'electronics',
      resolved: false, post_title: 'Headphones', post_body: 'Working headphones',
      marketplace_expires_at: { toMillis: () => id === 'young' ? Date.now() + 100000 : 0, toDate: () => new Date() }
    }) })` }))
  await page.route('**/src/services/marketplace.ts', route => route.fulfill({ contentType: 'text/javascript', body: `
    export const conditions = ['good'];
    export const marketplaceError = () => 'Test transfer stopped';
    export const transferFoundPost = async () => { window.transferCalls = (window.transferCalls || 0) + 1; throw new Error('test'); };
  ` }))
  await page.route('**/terms-transfer-test', route => route.fulfill({ contentType: 'text/html', body: `
    <html><body><div id="root"></div>
    <script type="module">
      import RefreshRuntime from '/@react-refresh';
      RefreshRuntime.injectIntoGlobalHook(window);
      window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => (type) => type;
      window.__vite_plugin_react_preamble_installed__ = true;
      const reactModule = await import('/node_modules/.vite/deps/react.js');
      const React = reactModule.default ?? reactModule;
      const clientModule = await import('/node_modules/.vite/deps/react-dom_client.js');
      const {createRoot} = clientModule.default ?? clientModule;
      const transferSource = await (await fetch('/src/pages/Marketplace/TransferFoundPost.tsx')).text();
      const routerUrl = transferSource.match(/"([^"]*react-router-dom[^"]*)"/)[1];
      const {MemoryRouter, Routes, Route, Link} = await import(routerUrl);
      const {default: Transfer} = await import('/src/pages/Marketplace/TransferFoundPost.tsx');
      await import('/src/index.css'); await import('/src/community.css'); await import('/src/theme.css');
      const h = React.createElement;
      createRoot(document.getElementById('root')).render(h(MemoryRouter, {initialEntries: ['/transfer/org/one']},
        ...['two', 'other', 'young'].map(id => h(Link, {to: '/transfer/org/' + id, key: id}, id)),
        h(Routes, null, h(Route, {path: '/transfer/:organizationId/:postId', element: h(Transfer)}))));
    </script></body></html>` }))
  page.on('pageerror', error => console.error(error.message))
  await page.goto('/terms-transfer-test')
  const agreement = page.getByRole('checkbox', { name: 'I have read and agree to the Marketplace Terms of Service.' })
  const confirm = page.getByRole('checkbox', { name: /I confirm this item/ })
  const submit = page.getByRole('button', { name: 'Create marketplace listing' })
  await expect(agreement).not.toBeChecked()
  await confirm.check()
  await expect(submit).toBeDisabled()
  await page.locator('form').evaluate(form => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
  await expect(page.getByRole('alert')).toContainText('Please agree to the Marketplace Terms')
  expect(await page.evaluate(() => (window as unknown as { transferCalls?: number }).transferCalls || 0)).toBe(0)
  await page.getByRole('button', { name: 'Read Marketplace Terms of Service' }).click()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(8)
  await expect(page.getByRole('dialog')).toContainText('Advisory recommendation')
  await page.keyboard.press('Escape')
  await expect(agreement).not.toBeChecked()
  await agreement.check()
  await expect(submit).toBeEnabled()
  await confirm.uncheck()
  await expect(submit).toBeDisabled()
  await confirm.check()
  await page.getByLabel('Title', { exact: true }).fill('')
  await submit.click()
  expect(await page.evaluate(() => (window as unknown as { transferCalls?: number }).transferCalls || 0)).toBe(0)
  await page.getByLabel('Title', { exact: true }).fill('Headphones')
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('Test transfer stopped')
  expect(await page.evaluate(() => (window as unknown as { transferCalls?: number }).transferCalls)).toBe(1)
  await page.getByRole('link', { name: 'two', exact: true }).click()
  await expect(agreement).not.toBeChecked()
  await expect(confirm).not.toBeChecked()
  for (const id of ['other', 'young']) {
    await page.getByRole('link', { name: id, exact: true }).click()
    await expect(page.getByText('This post is not eligible yet')).toBeVisible()
    await expect(submit).toHaveCount(0)
  }
})
