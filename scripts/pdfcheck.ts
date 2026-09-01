// Headless smoke test: run with `npm run check`.
//
// Bundled by Vite for node, so it exercises the real schema, validator and PDF
// writer without a browser. Run it after editing questions in
// src/form/schema.ts - it checks the conditional logic still resolves, that
// required fields are still enforced, and that every answer reaches the PDF.
import { writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { generatePdf } from '../src/pdf/generatePdf';
import { visibleSections, visibleFields } from '../src/form/schema';
import type { Answers } from '../src/form/types';
import { validateSection } from '../src/lib/validate';

const PNG_1x1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const answers: Answers = {
  title: 'Ms',
  familyName: 'O’Brien-Nguyễn',
  givenNames: 'Amelia Rose',
  preferredName: 'Amy',
  dob: '2015-06-19', // under 18, so the guardian questions must appear
  sexAtBirth: 'Female',
  genderIdentity: 'I use a different term',
  genderIdentity__other: 'Agender',
  pronouns: 'they/them',
  occupation: 'Student',
  countryOfBirth: 'Australia',
  atsi: 'No',
  languageAtHome: 'English',
  interpreter: 'Yes',
  interpreterLanguage: 'Vietnamese',
  accessibility: 'Uses a wheelchair — needs the ground floor consulting room.',
  addressStreet: '14 Plenty Road',
  addressSuburb: 'Mernda',
  addressState: 'VIC',
  addressPostcode: '3754',
  postalDifferent: 'No',
  mobile: '0412 345 678',
  email: 'test@example.com.au',
  preferredContact: 'SMS',
  smsReminders: true,
  ecName: 'Laura O’Brien',
  ecRelationship: 'Mother',
  ecPhone: '0400 000 000',
  ecMayDiscuss: 'Yes',
  hasCarer: 'No',
  guardianName: 'Laura O’Brien',
  guardianRelationship: 'Mother',
  hasMedicare: 'Yes',
  medicareNumber: '1234 56789 0',
  medicareIrn: '2',
  medicareExpiry: '08/2029',
  concessionCards: ['Health Care Card', 'DVA card'],
  concessionNumber: 'HC1234567 exp 06/2027',
  dvaColour: 'Gold',
  privateHealth: 'Yes',
  privateFund: 'Medibank 998877',
  claimType: 'No, a regular visit',
  previousPractice: 'Old Town Clinic, Epping',
  transferRecords: 'Yes, please request them',
  referredBy: 'Other',
  referredBy__other: 'Recommended by the school nurse',
  visitReason:
    'Ongoing cough for three weeks that is worse at night, plus a repeat script for the asthma preventer.',
  conditions: ['Asthma', 'Anxiety or depression'],
  otherConditions: 'Mild eczema, managed with a topical steroid.',
  surgeries: 'Grommets 2019\nTonsillectomy 2022',
  familyHistory: ['Diabetes', 'Heart disease before 60'],
  familyHistoryDetail: 'Maternal grandfather had a heart attack at 54.',
  pregnant: 'No',
  cervicalScreening: 'never',
  mammogram: 'never',
  medications:
    'Seretide 100/50, one inhalation twice a day\nVentolin, two puffs as needed\nSertraline 50mg each morning',
  supplements: 'Vitamin D 1000IU daily',
  hasAllergies: 'Yes',
  allergyDetails:
    'Penicillin - widespread rash and facial swelling within an hour, needed antihistamines.\nPeanuts - anaphylaxis, carries an EpiPen.',
  adverseReactions: 'Fainted after a flu vaccine in 2023, no other reaction.',
  immunisationsUpToDate: 'Yes',
  lastTetanus: '2022',
  lastFluVaccine: '2026',
  smoking: 'Never smoked',
  alcohol: 'Never',
  recreationalDrugs: 'No',
  exercise: '2 to 5 hours',
  heightCm: '152',
  weightKg: '44.5',
  livingSituation: 'With family',
  feelingSafe: 'Yes',
  consentPrivacy: true,
  consentTreatment: true,
  consentShare: true,
  consentMyHealthRecord: 'Yes',
  consentElectronic: true,
  consentImages: false,
  consentBilling: true,
  consentResults: 'Phone me to book a follow up appointment',
  signature: PNG_1x1,
  signedName: 'Laura O’Brien',
  signedCapacity: 'Parent or guardian',
};

const sections = visibleSections(answers);
console.log('sections shown:', sections.length);

let fieldCount = 0;
let problems = 0;
for (const s of sections) {
  const fields = visibleFields(s, answers);
  fieldCount += fields.length;
  const errors = validateSection(s, answers);
  for (const [id, message] of Object.entries(errors)) {
    problems++;
    console.log('  VALIDATION [' + s.id + '] ' + id + ': ' + message);
  }
}
console.log('fields shown:', fieldCount);

// Conditional logic assertions.
const ids = sections.flatMap((s) => visibleFields(s, answers).map((f) => f.id));
const expectShown = [
  'guardianName',
  'interpreterLanguage',
  'dvaColour',
  'cervicalScreening',
  'allergyDetails',
  'concessionNumber',
];
const expectHidden = ['postalAddress', 'claimDetails', 'carerDetails', 'smokingDetail'];
for (const id of expectShown) {
  if (!ids.includes(id)) {
    problems++;
    console.log('  MISSING conditional field: ' + id);
  }
}
for (const id of expectHidden) {
  if (ids.includes(id)) {
    problems++;
    console.log('  UNEXPECTED field shown: ' + id);
  }
}

// A blank form must fail validation on every required field.
const blankErrors = visibleSections({}).reduce(
  (n, s) => n + Object.keys(validateSection(s, {})).length,
  0,
);
console.log('required fields flagged on a blank form:', blankErrors);
if (blankErrors === 0) {
  problems++;
  console.log('  required-field validation is not firing');
}

const bytes = await generatePdf(answers);
const outPath = process.argv[2] ?? 'sample-intake.pdf';
writeFileSync(outPath, bytes);

const header = Buffer.from(bytes.slice(0, 5)).toString('latin1');
console.log('pdf bytes:', bytes.length, 'header:', JSON.stringify(header));
if (header !== '%PDF-') {
  problems++;
  console.log('  output is not a PDF');
}

/* Read the text back out of the PDF, so the check proves the answers were
   actually drawn rather than just that a file was produced. pdf-lib writes
   show-text operators as hex strings. */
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
    /* image and other non-flate streams */
  }
}
const drawn = [...content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)].map((x) =>
  Buffer.from(x[1], 'hex').toString('latin1'),
);
console.log('text runs drawn:', drawn.length);

const mustAppear = [
  'Amelia Rose',
  "O'Brien-Nguyen", // diacritics folded to Latin, not dropped
  '1234 56789 0',
  'Vietnamese',
  'Gold',
  'Penicillin',
  'I use a different term: Agender',
  'Yes, agreed',
  'Parent or guardian',
  'Page 1 of',
  'Confidential health information',
];
for (const probe of mustAppear) {
  if (!drawn.some((run) => run.includes(probe))) {
    problems++;
    console.log('  NOT DRAWN in the PDF: ' + probe);
  }
}

// Nothing should have been silently deleted from the patient's name.
if (drawn.some((run) => run.includes('Nguyn'))) {
  problems++;
  console.log('  characters were dropped from a name');
}

/* Layout guard. Every text-positioning operator must land inside the printable
   area, so a long answer cannot run off the page or collide with the footer.
   Body text sits above y=82; the footer line itself sits at y=52. */
const positions: Array<{ x: number; y: number }> = [];
for (const rawLine of content.split(String.fromCharCode(10))) {
  const line = rawLine.trim();
  if (!line.startsWith('1 0 0 1 ') || !line.endsWith(' Tm')) continue;
  const parts = line.split(' ');
  positions.push({ x: Number(parts[4]), y: Number(parts[5]) });
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
let offPage = 0;
let inFooter = 0;
for (const { x, y } of positions) {
  if (x < 41 || x > PAGE_W - 41 || y < 50 || y > PAGE_H - 41) offPage++;
  else if (y > 54 && y < 82) inFooter++;
}
console.log('positioned runs:', positions.length, 'off-page:', offPage, 'in footer band:', inFooter);
if (offPage > 0) {
  problems++;
  console.log('  text drawn outside the printable area');
}
if (inFooter > 0) {
  problems++;
  console.log('  text drawn into the footer band');
}

console.log('wrote:', outPath);
console.log(problems === 0 ? 'RESULT: PASS' : 'RESULT: FAIL (' + problems + ' problems)');
process.exit(problems === 0 ? 0 : 1);
