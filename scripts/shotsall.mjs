// Screenshot every screen of every form, for a layout review.
//
//   node scripts/shotsall.mjs [baseUrl] [outDir] [width] [height]

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5173';
const outDir = process.argv[3] ?? '.shotsall';
const width = Number(process.argv[4] ?? 1180);
const height = Number(process.argv[5] ?? 900);
mkdirSync(outDir, { recursive: true });

const SPECIFIC = {
  addressPostcode: '3754',
  addressSuburb: 'Example Suburb',
  addressStreet: '14 Example Street',
  patientName: 'Amelia Rose Nguyen',
  mobile: '0412 345 678',
  homePhone: '0398 765 432',
  ecPhone: '0400 111 222',
  ecAlternatePhone: '0400 333 444',
  email: 'patient@example.com',
  medicareNumber: '2123 45670 1',
  medicareIrn: '2',
  medicareExpiry: '08/2029',
  lastTetanus: '2019',
  lastFluVaccine: '2024',
  allergies: 'Penicillin - rash',
  signedName: 'Amelia Rose Nguyen',
  clinician: 'Dr Sarah Chen',
  procedureName: 'Skin lesion excision, left forearm',
  heightCm: '168',
  weightKg: '64',
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height } });
await page.goto(base, { waitUntil: 'networkidle' });

const formNames = await page.$$eval('.form-card-name', (els) => els.map((e) => e.textContent.trim()));
console.log('forms:', formNames.join(', '));

async function fillScreen() {
  for (const wrapper of await page.$$('[data-field]')) {
    const id = await wrapper.getAttribute('data-field');

    const select = await wrapper.$('select');
    if (select) {
      const values = await select.$$eval('option', (os) => os.map((o) => o.value).filter(Boolean));
      if (values.length) await select.selectOption(values[0]);
      continue;
    }
    const radio = await wrapper.$('input[type="radio"]');
    if (radio) {
      await radio.check();
      continue;
    }
    const checks = await wrapper.$$('input[type="checkbox"]');
    if (checks.length) {
      await checks[0].check();
      continue;
    }
    const textarea = await wrapper.$('textarea');
    if (textarea) {
      await textarea.fill('A sample answer that is long enough to wrap onto a second line here.');
      continue;
    }
    const dates = await wrapper.$$('.datepart-input');
    if (dates.length === 3) {
      await dates[0].fill('19');
      await dates[1].fill('06');
      await dates[2].fill('1978');
      continue;
    }
    const input = await wrapper.$('input');
    if (input) await input.fill(SPECIFIC[id] ?? 'Sample answer');
  }
}

for (const name of formNames) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
  await page.waitForSelector('[data-field]');

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  for (let screen = 1; screen <= 12; screen++) {
    const title = await page.$eval('.topbar-title', (e) => e.textContent.trim()).catch(() => '');
    await fillScreen();

    const file = outDir + '/' + slug + '-' + String(screen).padStart(2, '0') + '.png';
    await page.screenshot({ path: file, fullPage: true });
    console.log(file + '   [' + title + ']');

    if (await page.$('.sigpad-canvas')) break;

    const before = await page.textContent('body');
    const next = await page.$('footer button.btn-primary');
    if (!next) break;
    await next.click();
    await page.waitForTimeout(180);
    if ((await page.textContent('body')) === before) {
      console.log('   stuck on ' + title);
      break;
    }
  }
}

await browser.close();
