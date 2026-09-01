// Screenshot every screen of the kiosk, for looking at the layout.
//
//   node scripts/shots.mjs [baseUrl] [outDir]
//
// Not part of the checks - this exists so the design can be reviewed against
// what the browser actually renders rather than against the CSS.

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5173';
const outDir = process.argv[3] ?? '.shots';
mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: 'landscape', width: 1180, height: 820 },
  { name: 'portrait', width: 820, height: 1180 },
];

const browser = await chromium.launch();
const shots = [];

async function shoot(page, name) {
  const file = outDir + '/' + name + '.png';
  await page.screenshot({ path: file });
  shots.push(file);
}

/** Fill whatever is on screen, the way the UI check does. */
async function fillScreen(page) {
  const fields = await page.$$('[data-field]');
  for (const wrapper of fields) {
    const select = await wrapper.$('select');
    if (select) {
      const values = await select.$$eval('option', (os) =>
        os.map((o) => o.value).filter((v) => v !== ''),
      );
      if (values.length) await select.selectOption(values[0]);
      continue;
    }
    const radio = await wrapper.$('input[type="radio"]');
    if (radio) {
      await radio.check();
      continue;
    }
    const box = await wrapper.$('input[type="checkbox"]');
    if (box) {
      await box.check();
      continue;
    }
    const textarea = await wrapper.$('textarea');
    if (textarea) {
      await textarea.fill('Sample answer, long enough to show how the box wraps a second line.');
      continue;
    }
    const dateBoxes = await wrapper.$$('.datepart-input');
    if (dateBoxes.length === 3) {
      await dateBoxes[0].fill('19');
      await dateBoxes[1].fill('06');
      await dateBoxes[2].fill('1978');
      continue;
    }
    const input = await wrapper.$('input');
    if (input) {
      const id = await wrapper.getAttribute('data-field');
      const specific = {
        addressPostcode: '3754',
        addressSuburb: 'Example Suburb',
        addressStreet: '14 Example Street',
        patientName: 'Amelia Rose Nguyen',
        mobile: '0412 345 678',
        allergies: 'Penicillin - rash',
        signedName: 'Amelia Rose Nguyen',
        clinician: 'Dr Sarah Chen',
        procedureName: 'Skin lesion excision, left forearm',
      };
      await input.fill(specific[id] ?? 'Sample text');
    }
  }
}

for (const vp of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await page.goto(base, { waitUntil: 'networkidle' });

  await shoot(page, vp.name + '-1-hero');

  // Treatment record: the short form, and the one with mixed field widths.
  await page.getByRole('button', { name: /Treatment record/ }).click();
  await page.waitForSelector('[data-field]');
  await shoot(page, vp.name + '-2-identity-empty');

  // Validation state.
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.waitForSelector('.form-error');
  await shoot(page, vp.name + '-3-errors');

  await fillScreen(page);
  await shoot(page, vp.name + '-4-identity-filled');

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.waitForTimeout(200);
  await fillScreen(page);
  await shoot(page, vp.name + '-5-treatment');

  await page.getByRole('button', { name: /Review my answers|Next/ }).click();
  await page.waitForSelector('.sigpad-canvas');
  await fillScreen(page);

  // Draw something in the signature box.
  const pad = await page.$('.sigpad-canvas');
  const box = await pad.boundingBox();
  await page.mouse.move(box.x + 60, box.y + box.height * 0.65);
  await page.mouse.down();
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    await page.mouse.move(
      box.x + 60 + t * (box.width - 160),
      box.y + box.height * (0.65 - Math.sin(t * Math.PI * 2.2) * 0.22),
    );
  }
  await page.mouse.up();
  await shoot(page, vp.name + '-6-signature');

  await page.getByRole('button', { name: /Review my answers/ }).click();
  await page.waitForSelector('.review-section');
  await shoot(page, vp.name + '-7-review');

  await page.close();
}

// A long form screen with many choice chips and a statement block.
const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
await page.goto(base, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Vaccination consent/ }).click();
await page.waitForSelector('[data-field]');
await fillScreen(page);
await page.getByRole('button', { name: 'Next', exact: true }).click();
await page.waitForTimeout(250);
await shoot(page, 'landscape-8-choices-and-statement');
await page.close();

await browser.close();
console.log(shots.join('\n'));
