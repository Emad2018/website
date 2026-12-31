// Drives the real app: the four original bugs, import, autosave, drag and cloud errors (needs playwright).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const file = (p) => fileURLToPath(new URL(p, import.meta.url));
const server = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());
let cloudStatus = 404;
await page.route('**/*amazonaws.com/**', (r) => r.fulfill({ status: cloudStatus, contentType: 'application/json',
  headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: '{"message":"x"}' }));
await page.goto(`${server.url}/frontend/index.html`);
const settle = () => page.waitForTimeout(350);
const headings = () => page.$$eval('#sheet h2', (els) => els.map((e) => e.textContent));
const nameBox = page.getByRole('textbox', { name: 'Full name' });

await nameBox.fill('<img src=x onerror="window.pwned=1">'); await settle();
assert.equal(await page.evaluate(() => window.pwned), undefined, 'user text must never run');
assert.equal(await page.locator('#sheet img').count(), 0);
console.log('ok   typed HTML stays text');

await page.setInputFiles('#import', file('../data/raghda.json')); await settle();
assert.equal(await nameBox.inputValue(), 'Raghda Hemdan');
assert.equal((await headings())[0], 'Professional Experience');
console.log('ok   import JSON');

await page.locator('[data-section="education"] > summary').locator('button[title="Move up"]').click(); await settle();
assert.equal((await headings())[0], 'Education', 'order must reach the CV');
await page.dragAndDrop('[data-section="skills"] > summary .handle', '[data-section="education"] > summary'); await settle();
assert.equal((await headings())[0], 'Technical Skills', 'dragging a section reorders the CV');
console.log('ok   section order: buttons and drag');

await page.locator('[data-section="experience"] > summary .grow').click();
const before = await headings();
const cards = page.locator('[data-section="experience"] .card');
await page.setViewportSize({ width: 1400, height: 2600 }); // both cards visible, so no mid-drag scrolling
await cards.nth(1).locator('.handle').dragTo(cards.nth(0).locator('.card-bar')); await settle();
await page.setViewportSize({ width: 1400, height: 900 });
assert.match(await page.locator('#sheet .cv-experience h3').first().textContent(), /Avelabs/);
assert.deepEqual(await headings(), before, 'item drag must not move sections');
console.log('ok   drag one entry only');

await page.reload(); await settle();
assert.equal(await nameBox.inputValue(), 'Raghda Hemdan');
assert.equal((await headings())[0], 'Technical Skills');
console.log('ok   autosaved draft survives reload');

await page.fill('#profile-id', 'nobody'); await page.fill('#access-key', 'long-enough-key');
await page.click('#cloud-load'); await settle();
assert.match(await page.textContent('#status'), /No record found/);
assert.equal(await nameBox.inputValue(), 'Raghda Hemdan', 'failed load must not wipe the form');
cloudStatus = 403; await page.click('#cloud-load'); await settle();
assert.match(await page.textContent('#status'), /Wrong access key/);
assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('long-enough-key')), false);
console.log('ok   cloud errors keep your data; key is not stored');

await page.setInputFiles('#import', file('../data/abdelrahman.v1.json')); await settle();
assert.equal(await page.inputValue('#template'), 'sidebar');
assert.equal(await page.locator('#sheet .cv-experience .cv-entry').count(), 6);
console.log('ok   original-format JSON still opens');

await page.setInputFiles('#import', file('../data/raghda.json')); await settle();
await page.locator('.check > summary').click();
await page.fill('#job', 'Looking for an engineer with CANoe, AUTOSAR, Python and ISO 26262 knowledge. Python required.'); await settle();
assert.match(await page.textContent('#match'), /Missing: .*python/);
assert.match(await page.textContent('#issues'), /country code/);
console.log('ok   CV check and keyword match');

if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
await page.setViewportSize({ width: 390, height: 800 }); await settle();
assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 392), 'no sideways scroll on phones');
console.log('ok   phone width');
assert.deepEqual(errors, []);
await browser.close();
server.close();
