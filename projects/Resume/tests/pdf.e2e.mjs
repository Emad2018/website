// Prints every template to PDF and checks the text a CV scanner would extract (needs playwright + pdftotext).
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { serve } from './server.mjs';
import { normalize } from '../frontend/js/model/resume.js';
import { TEMPLATES } from '../frontend/js/render/templates.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const outDir = process.argv[2] || 'out';
mkdirSync(outDir, { recursive: true });
const data = normalize(JSON.parse(readFileSync(new URL('../data/raghda.json', import.meta.url))));
const server = await serve();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${server.url}/tests/harness.html`);
await page.waitForFunction(() => window.ready);
let failed = 0;

for (const t of TEMPLATES) {
  await page.evaluate((d) => window.show(d), { ...data, settings: { ...data.settings, template: t.id, sectionOrder: t.order ?? data.settings.sectionOrder } });
  const pdf = `${outDir}/${t.id}.pdf`;
  await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true });
  // No -layout: content-stream order, which is what simple parsers see.
  const text = execFileSync('pdftotext', ['-raw', pdf, '-']).toString();
  const flat = text.replace(/\s+/g, ' ').toLowerCase();
  const pages = text.split('\f').length - 1;
  const expected = ['raghda hemdan', 'raghdathrwat21@gmail.com', '01035760687', 'professional experience',
    'embedded software engineer — valeo', 'apr 2023 – present', 'embedded software intern — avelabs', 'education',
    'ain shams university', 'technical skills', 'vector canoe, codebeamer', 'courses & training', 'arabic (mother tongue)'];
  const missing = expected.filter((e) => !flat.includes(e));
  const order = flat.indexOf('— valeo') < flat.indexOf('— avelabs');
  if (missing.length || !order) failed++;
  console.log(`${missing.length || !order ? 'FAIL' : 'ok  '} ${t.id.padEnd(9)} pages=${pages}${missing.length ? ' missing: ' + missing.join(' | ') : ''}`);
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
