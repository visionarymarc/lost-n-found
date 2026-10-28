import { test } from '@playwright/test'
import assert from 'node:assert/strict'

// Chromium's software renderer makes WebGL checks usable on CI without a GPU.
test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } })

test('first-person mouse capture, look, movement, escape, inventory, resume, and cleanup', async ({ page }, testInfo) => {
const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
test.setTimeout(90000);
 await page.goto('/games');
 await page.getByLabel('Email address',{exact:true}).fill('alice@example.test');
 await page.getByLabel('Password',{exact:true}).fill('LocalDemo123!');
 await page.getByRole('main').getByRole('button',{name:'Log in',exact:true}).click();
 await page.getByRole('button',{name:'Enter the library',exact:true}).waitFor({timeout:60000});
 await page.getByRole('button',{name:'Enter the library',exact:true}).click();
 await page.waitForFunction(()=>document.pointerLockElement?.tagName==='CANVAS');
 await page.waitForTimeout(1000);
 await page.screenshot({path:testInfo.outputPath('library-first-person.png'),fullPage:true});
 const before=await page.locator('.library-minimap g').getAttribute('transform');
 // Real relative mouse events through the browser, then keyboard movement.
 await page.mouse.move(500,450); await page.mouse.move(620,480,{steps:4});
 await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w');
 await page.waitForTimeout(250);
 const after=await page.locator('.library-minimap g').getAttribute('transform');assert.notEqual(before,after);
 assert.equal(await page.locator('.library-stage').evaluate(el=>getComputedStyle(el).cursor),'none');
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Resume exploring'}).waitFor();
 await page.waitForFunction(()=>document.pointerLockElement===null);
 await page.waitForTimeout(1300);
 await page.getByRole('button',{name:'Resume exploring'}).click();
 await page.waitForFunction(()=>document.pointerLockElement?.tagName==='CANVAS');
 await page.keyboard.press('i');
 await page.getByRole('heading',{name:'Your satchel'}).waitFor();
 await page.waitForFunction(()=>document.pointerLockElement===null);
 await page.getByRole('button',{name:'Close satchel'}).click();
 await page.getByRole('button',{name:'Graphics: High'}).click();
 await page.waitForTimeout(1300);
 await page.getByRole('button',{name:'Resume exploring'}).click();
 await page.waitForFunction(()=>document.pointerLockElement?.tagName==='CANVAS');
 await page.evaluate(()=>document.exitPointerLock());
 await page.getByRole('button',{name:'Resume exploring'}).waitFor();
 await page.goto('/loggedin');
 assert.equal(await page.evaluate(()=>document.pointerLockElement),null);
 assert.equal(await page.locator('.library-viewport canvas').count(),0);
 assert.deepEqual(errors,[]);

})
