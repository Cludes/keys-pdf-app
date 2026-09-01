// Rasterise the sample PDFs so the print design can be looked at.
//
//   npm run check:pdf          # writes the samples into .pdfcheck/
//   node scripts/pdfshots.mjs  # renders them to .pdfshots/*.png
//
// Renders with pdf.js inside a headless browser, because that is the one
// PDF renderer already available here.

import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const inDir = process.argv[2] ?? '.pdfcheck';
const outDir = process.argv[3] ?? '.pdfshots';
mkdirSync(outDir, { recursive: true });

const pdfjs = readFileSync('node_modules/pdfjs-dist/build/pdf.min.mjs', 'utf8');
const worker = readFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'utf8');

const files = readdirSync(inDir).filter((f) => f.endsWith('.pdf'));
if (files.length === 0) {
  console.error('No PDFs in ' + inDir + '. Run `npm run check:pdf` first.');
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 } });
await page.setContent('<!doctype html><body style="margin:0"></body>');
await page.addScriptTag({ content: worker + '\nwindow.__worker = true;', type: 'module' });
await page.addScriptTag({ content: pdfjs + '\nwindow.pdfjsLib = pdfjsLib;', type: 'module' });
await page.waitForFunction(() => Boolean(window.pdfjsLib));

for (const file of files) {
  const bytes = readFileSync(inDir + '/' + file);
  const pages = await page.evaluate(
    async ({ data }) => {
      const lib = window.pdfjsLib;
      lib.GlobalWorkerOptions.workerSrc = '';
      const doc = await lib.getDocument({ data: Uint8Array.from(data), useWorkerFetch: false }).promise;
      const out = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const p = await doc.getPage(n);
        const viewport = p.getViewport({ scale: 1.6 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await p.render({ canvasContext: ctx, viewport }).promise;
        out.push(canvas.toDataURL('image/png'));
      }
      return out;
    },
    { data: Array.from(bytes) },
  );

  pages.forEach((dataUrl, i) => {
    const name = file.replace(/\.pdf$/, '') + '-p' + (i + 1) + '.png';
    writeFileSync(outDir + '/' + name, Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log(outDir + '/' + name);
  });
}

await browser.close();
