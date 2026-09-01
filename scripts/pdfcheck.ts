// Headless smoke test: run with `npm run check:pdf`.
//
// Bundled by Vite for node, so it exercises the real forms, validator and PDF
// writer without a browser. Every form in the registry is filled in
// automatically and rendered, so adding a form, or a question to a module, is
// covered here without touching this file.

import { writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { PDFDocument } from 'pdf-lib';
import { generatePdf } from '../src/pdf/generatePdf';
import { forms, visibleSections, visibleFields } from '../src/form/schema';
import type { Answers, FieldDef, FormDef } from '../src/form/types';
import { isoFromParts, otherId, partId } from '../src/form/types';
import { validateSection } from '../src/lib/validate';
import { MEDICARE } from '../src/form/common';

const outDir = process.argv[2] ?? '.';

const PNG_1x1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

let problems = 0;
const fail = (message: string) => {
  problems++;
  console.log('    FAIL: ' + message);
};

/* Answers that must be exact for a field to validate. Everything else is
   filled generically from the field's type. */
const SPECIFIC: Record<string, string> = {
  addressPostcode: '3754',
  medicareNumber: '2123 45670 1', // a number whose check digit is correct
  medicareIrn: '2',
  lastTetanus: '2019',
  lastFluVaccine: '2024',
  email: 'test@example.com.au',
  medicareExpiry: '08/2029',
};

/** Fill one field with something a patient plausibly would. */
function fillField(f: FieldDef, answers: Answers): void {
  if (f.type === 'statement') return;

  switch (f.type) {
    case 'signature':
      answers[f.id] = PNG_1x1;
      return;
    case 'checkbox':
      answers[f.id] = true;
      return;
    case 'checkboxGroup':
      // Take the first real option, avoiding the exclusive "none" entries.
      answers[f.id] = [(f.options ?? []).find((o) => !o.startsWith('None')) ?? 'Yes'];
      break;
    case 'radio':
    case 'select':
      answers[f.id] = (f.options ?? ['Yes'])[0];
      break;
    case 'dateParts': {
      const [d, m, y] = f.id === 'dob' ? ['19', '06', '1978'] : ['04', '09', '2025'];
      answers[partId(f.id, 'day')] = d;
      answers[partId(f.id, 'month')] = m;
      answers[partId(f.id, 'year')] = y;
      answers[f.id] = isoFromParts(d, m, y);
      break;
    }
    case 'textarea':
      answers[f.id] = 'Sample answer for ' + f.id + '.\nSecond line, to exercise wrapping.';
      break;
    case 'tel':
      answers[f.id] = '0412 345 678';
      break;
    case 'number':
      answers[f.id] = '42';
      break;
    default:
      answers[f.id] = 'Sample ' + f.id;
  }

  if (SPECIFIC[f.id] !== undefined) answers[f.id] = SPECIFIC[f.id];
  // A chosen "other" option needs its paired free-text box.
  if (f.otherOption && answers[f.id] === f.otherOption) {
    answers[otherId(f.id)] = 'Free text for ' + f.id;
  }
}

/**
 * Fill a whole form. Answering a question can reveal another, so keep passing
 * over the form until nothing new appears.
 */
function fillForm(form: FormDef): Answers {
  const answers: Answers = {};
  for (let pass = 0; pass < 8; pass++) {
    const before = Object.keys(answers).length;
    for (const section of visibleSections(form, answers)) {
      for (const field of visibleFields(section, answers)) {
        if (answers[field.id] === undefined) fillField(field, answers);
      }
    }
    if (Object.keys(answers).length === before) break;
  }
  return answers;
}

interface Extracted {
  runs: string[];
  positions: Array<{ x: number; y: number }>;
}

/* pdf-lib stores the page objects inside compressed object streams, so they
   cannot be counted by scanning the raw bytes - read them back properly. */
const pageCount = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPageCount();

/** Pull the drawn text back out of a PDF, so we can assert on what is on paper. */
function extract(bytes: Uint8Array): Extracted {
  const raw = Buffer.from(bytes);
  const latin = raw.toString('latin1');
  let content = '';
  const streams = /stream\r?\n/g;
  let match: RegExpExecArray | null;
  while ((match = streams.exec(latin)) !== null) {
    const start = match.index + match[0].length;
    const end = latin.indexOf('endstream', start);
    if (end < 0) continue;
    try {
      content += inflateSync(raw.subarray(start, end)).toString('latin1');
    } catch {
      /* images and other non-flate streams */
    }
  }

  // pdf-lib writes show-text operators as hex strings, not literal (...).
  const runs = [...content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)].map((x) =>
    Buffer.from(x[1], 'hex').toString('latin1'),
  );

  const positions: Array<{ x: number; y: number }> = [];
  for (const rawLine of content.split(String.fromCharCode(10))) {
    const line = rawLine.trim();
    if (!line.startsWith('1 0 0 1 ') || !line.endsWith(' Tm')) continue;
    const parts = line.split(' ');
    positions.push({ x: Number(parts[4]), y: Number(parts[5]) });
  }

  return { runs, positions };
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;

/* ---------------------------------------------------------------------- *
 * Every form in the registry
 * ---------------------------------------------------------------------- */

console.log('forms in the registry:', forms.length);

for (const form of forms) {
  console.log('\n' + form.name + '  [' + form.id + ']');

  // A blank form must refuse to pass, on every required question.
  const blank = visibleSections(form, {}).reduce(
    (n, s) => n + Object.keys(validateSection(s, {})).length,
    0,
  );
  if (blank === 0) fail('a blank form raised no required-field errors');

  const answers = fillForm(form);

  let fieldCount = 0;
  for (const section of visibleSections(form, answers)) {
    const fields = visibleFields(section, answers);
    fieldCount += fields.length;
    for (const [id, message] of Object.entries(validateSection(section, answers))) {
      fail('[' + section.id + '] ' + id + ': ' + message);
    }
  }

  const bytes = await generatePdf(form, answers);
  const header = Buffer.from(bytes.slice(0, 5)).toString('latin1');
  if (header !== '%PDF-') fail('output is not a PDF');

  const { runs, positions } = extract(bytes);
  const pages = await pageCount(bytes);

  // Nothing may be drawn outside the printable area or into the footer band.
  let offPage = 0;
  let inFooter = 0;
  for (const { x, y } of positions) {
    if (x < 41 || x > PAGE_W - 41 || y < 50 || y > PAGE_H - 41) offPage++;
    else if (y > 54 && y < 82) inFooter++;
  }
  if (offPage > 0) fail(offPage + ' text runs fall outside the printable area');
  if (inFooter > 0) fail(inFooter + ' text runs collide with the footer');

  // The identifiers a clinician looks for first belong in the band at the top.
  for (const label of ['PATIENT', 'DATE OF BIRTH', 'COMPLETED']) {
    if (!runs.some((r) => r.includes(label))) fail('the identity band is missing ' + label);
  }

  // A page that comes loose from a file must still say what it is and whose.
  if (pages > 1 && !runs.some((r) => r.includes('(DOB '))) {
    fail('continuation pages carry no running header');
  }

  // Dates must be printed, not dumped as stored.
  const rawIso = runs.filter((r) => /\d{4}-\d{2}-\d{2}/.test(r));
  if (rawIso.length > 0) fail('a raw ISO date reached the page: ' + rawIso[0]);

  // The form's own name and the confidentiality footer belong on every PDF.
  if (!runs.some((r) => r.includes(form.name))) fail('the form name is not on the PDF');
  if (!runs.some((r) => r.includes('Confidential health information'))) {
    fail('the confidentiality footer is missing');
  }

  // Every visible question should have its label on the page. Labels wrap, so
  // match on the first drawn line of each.
  const notDrawn = visibleSections(form, answers)
    .flatMap((s) => visibleFields(s, answers))
    .filter((f) => f.type !== 'statement' && f.type !== 'signature')
    .filter((f) => {
      const label = f.pdfLabel ?? f.label;
      return !runs.some((r) => r.length > 0 && label.startsWith(r));
    })
    .map((f) => f.id);
  if (notDrawn.length > 0) fail('labels not drawn: ' + notDrawn.slice(0, 4).join(', '));

  const file = outDir + '/sample-' + form.id + '.pdf';
  writeFileSync(file, bytes);
  console.log(
    '  ' +
      form.sections.length +
      ' screens, ' +
      fieldCount +
      ' fields, ' +
      pages +
      ' page(s), ' +
      runs.length +
      ' text runs -> ' +
      file,
  );
}

/* ---------------------------------------------------------------------- *
 * Behaviour that is easy to break and expensive to get wrong
 * ---------------------------------------------------------------------- */

console.log('\nTargeted checks');

// The one-page form must actually stay one page.
const shortForm = forms.find((f) => f.id === 'treatment-record');
if (!shortForm) {
  fail('the treatment record form is missing from the registry');
} else {
  const pages = await pageCount(await generatePdf(shortForm, fillForm(shortForm)));
  console.log('  treatment record pages:', pages);
  if (pages !== 1) fail('the treatment record should be one page, got ' + pages);
}

// Medicare check digit.
if (MEDICARE.check('2123 45670 1') !== true) fail('a valid Medicare number was rejected');
if (MEDICARE.check('2132 45670 1') !== false) fail('a transposed Medicare number was accepted');

const first = forms[0];

// Diacritics must fold rather than disappear.
const nameRuns = extract(
  await generatePdf(first, { ...fillForm(first), patientName: 'Nguyễn Thị Hoa' }),
).runs;
if (!nameRuns.some((r) => r.includes('Nguyen Thi Hoa'))) {
  fail('a name with diacritics was not folded to Latin');
}
if (nameRuns.some((r) => r.includes('Nguyn'))) fail('characters were dropped from a name');

// The clinical alerts panel must surface an allergy...
const alertRuns = extract(
  await generatePdf(first, { ...fillForm(first), allergies: 'Penicillin - anaphylaxis' }),
).runs;
if (!alertRuns.some((r) => r.includes('CLINICAL ALERTS'))) fail('the alerts panel did not render');
if (!alertRuns.some((r) => r.includes('Penicillin - anaphylaxis'))) {
  fail('the allergy did not reach the alerts panel');
}
console.log('  alerts panel raised for an allergy: yes');

// ...and stay away when there is nothing to flag.
const calmRuns = extract(
  await generatePdf(first, { ...fillForm(first), allergies: 'None known' }),
).runs;
if (calmRuns.some((r) => r.includes('CLINICAL ALERTS'))) {
  fail('the alerts panel rendered with nothing to flag');
}
console.log('  alerts panel suppressed for "None known": yes');

console.log('\n' + (problems === 0 ? 'RESULT: PASS' : 'RESULT: FAIL (' + problems + ' problems)'));
process.exit(problems === 0 ? 0 : 1);
