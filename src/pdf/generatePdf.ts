import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { Answers, FieldDef, FormDef } from '../form/types';
import { str, list } from '../form/types';
import { otherId } from '../form/types';
import { patientLabel, visibleFields, visibleSections } from '../form/schema';
import { collectAlerts } from '../form/alerts';
import { practice } from '../config';

/* Page geometry, in points. A4 is 595.28 x 841.89. */
const PAGE = { w: 595.28, h: 841.89 };
const MARGIN = 42;
const CONTENT_W = PAGE.w - MARGIN * 2;
const LABEL_W = 190;
const VALUE_X = MARGIN + LABEL_W + 10;
const VALUE_W = CONTENT_W - LABEL_W - 10;
const FOOTER_H = 40;
/* Height to keep free for a signature block: the box, the printed name and
   date under it, and the label above. Used to stop a closing section being
   split with the signature stranded overleaf. */
const SIGNATURE_BLOCK_H = 150;

const INK = rgb(0.09, 0.11, 0.13);
const MUTED = rgb(0.42, 0.45, 0.5);
const RULE = rgb(0.85, 0.87, 0.89);
const ACCENT = rgb(0.09, 0.27, 0.42);
const ALERT = rgb(0.62, 0.07, 0.22);
const ALERT_BG = rgb(0.99, 0.95, 0.96);

interface Ctx {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  regular: PDFFont;
  bold: PDFFont;
  pages: PDFPage[];
  /** Printed across the top of every page after the first. */
  running: string;
}

/** Split text into lines that fit `width` at `size`. Honours existing newlines. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = '';
    for (const word of words) {
      const candidate = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) {
        line = candidate;
      } else {
        if (line) out.push(line);
        // A single word longer than the column: hard-break it.
        if (font.widthOfTextAtSize(word, size) > width) {
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, size) > width) {
              out.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          line = chunk;
        } else {
          line = word;
        }
      }
    }
    if (line) out.push(line);
  }
  return out;
}

/** Characters the WinAnsi standard fonts can actually draw. */
const encodable = (code: number) =>
  (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || code === 0x0a || code === 0x09;

/**
 * The standard PDF fonts are WinAnsi encoded, so anything outside Latin-1
 * cannot be drawn. Rather than silently deleting those characters - which
 * would misspell a patient's name on their record - fold them down to their
 * nearest Latin form (Nguyen for Nguyen with diacritics, Lodz for Lodz, and so
 * on) and normalise the punctuation a phone keyboard produces.
 *
 * Scripts with no Latin form at all (CJK, Arabic, Thai) still cannot be drawn.
 * To support those, embed a Unicode TTF with @pdf-lib/fontkit in place of the
 * StandardFonts below.
 */
function safe(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (encodable(code)) {
      out += ch;
      continue;
    }
    switch (ch) {
      case '‘':
      case '’':
      case '‚':
      case '‛':
        out += "'";
        continue;
      case '“':
      case '”':
      case '„':
        out += '"';
        continue;
      case '–':
      case '—':
      case '−':
        out += '-';
        continue;
      case '…':
        out += '...';
        continue;
      case '€':
        out += 'EUR';
        continue;
      default:
        break;
    }
    // Strip the combining marks and keep whatever base letter survives.
    const folded = ch
      .normalize('NFKD')
      .split('')
      .filter((c) => {
        const p = c.codePointAt(0) ?? 0;
        return !(p >= 0x0300 && p <= 0x036f) && encodable(p);
      })
      .join('');
    out += folded;
  }
  return out;
}

function newPage(ctx: Ctx): void {
  ctx.page = ctx.doc.addPage([PAGE.w, PAGE.h]);
  ctx.pages.push(ctx.page);
  ctx.y = PAGE.h - MARGIN;

  /* A page that comes loose from a file has to say what it is and whose it
     is, so every continuation page carries the form and the patient. */
  if (ctx.pages.length > 1 && ctx.running) {
    ctx.page.drawText(safe(ctx.running), {
      x: MARGIN,
      y: ctx.y - 9,
      size: 8.5,
      font: ctx.bold,
      color: MUTED,
    });
    ctx.y -= 16;
    ctx.page.drawLine({
      start: { x: MARGIN, y: ctx.y },
      end: { x: PAGE.w - MARGIN, y: ctx.y },
      thickness: 0.5,
      color: RULE,
    });
    ctx.y -= 20;
  }
}

/** Reserve `needed` points of vertical space, starting a page if it will not fit. */
function reserve(ctx: Ctx, needed: number): void {
  if (ctx.y - needed < MARGIN + FOOTER_H) newPage(ctx);
}

function drawHeader(ctx: Ctx, formName: string): void {
  const { page, bold, regular } = ctx;
  page.drawText(safe(practice.name), {
    x: MARGIN,
    y: ctx.y - 18,
    size: 17,
    font: bold,
    color: ACCENT,
  });
  page.drawText(safe(formName), {
    x: MARGIN,
    y: ctx.y - 34,
    size: 11,
    font: regular,
    color: MUTED,
  });

  const right = [practice.addressLine, practice.phone, 'ABN ' + practice.abn];
  right.forEach((line, i) => {
    const t = safe(line);
    const w = regular.widthOfTextAtSize(t, 8.5);
    page.drawText(t, {
      x: PAGE.w - MARGIN - w,
      y: ctx.y - 16 - i * 11,
      size: 8.5,
      font: regular,
      color: MUTED,
    });
  });

  ctx.y -= 44;
  page.drawLine({
    start: { x: MARGIN, y: ctx.y },
    end: { x: PAGE.w - MARGIN, y: ctx.y },
    thickness: 1.2,
    color: ACCENT,
  });
  ctx.y -= 18;
}

/**
 * The alert panel at the top of page 1. Nothing is drawn when the patient
 * raised no flags, so a clean form stays clean.
 */
function drawAlerts(ctx: Ctx, a: Answers): void {
  const alerts = collectAlerts(a);
  if (alerts.length === 0) return;

  const size = 9;
  const lineH = 12;
  const padX = 12;
  const innerW = CONTENT_W - padX * 2;

  // Lay the lines out first so the box can be drawn at the right height.
  const laid = alerts.map((alert) => {
    const prefix = safe(alert.label) + ': ';
    const prefixW = ctx.bold.widthOfTextAtSize(prefix, size);
    const lines = wrap(safe(alert.detail), ctx.regular, size, innerW - prefixW);
    return { alert, prefix, prefixW, lines };
  });

  const bodyH = laid.reduce((n, item) => n + Math.max(1, item.lines.length) * lineH, 0);
  const boxH = bodyH + 26;
  reserve(ctx, boxH + 10);

  const top = ctx.y;
  const boxY = top - boxH;

  ctx.page.drawRectangle({
    x: MARGIN,
    y: boxY,
    width: CONTENT_W,
    height: boxH,
    color: ALERT_BG,
    borderColor: ALERT,
    borderWidth: 0.8,
  });
  // Solid left edge, so the panel reads at a glance.
  ctx.page.drawRectangle({ x: MARGIN, y: boxY, width: 3, height: boxH, color: ALERT });

  ctx.page.drawText('CLINICAL ALERTS', {
    x: MARGIN + padX,
    y: top - 14,
    size: 8.5,
    font: ctx.bold,
    color: ALERT,
  });

  let y = top - 26;
  for (const item of laid) {
    const colour = item.alert.urgent ? ALERT : INK;
    ctx.page.drawText(item.prefix, {
      x: MARGIN + padX,
      y: y - lineH + 3,
      size,
      font: ctx.bold,
      color: colour,
    });
    (item.lines.length ? item.lines : ['-']).forEach((line, i) => {
      ctx.page.drawText(line, {
        x: MARGIN + padX + (i === 0 ? item.prefixW : 0),
        y: y - lineH * (i + 1) + 3,
        size,
        font: ctx.regular,
        color: colour,
      });
    });
    y -= Math.max(1, item.lines.length) * lineH;
  }

  ctx.y = boxY - 14;
}

function drawSectionTitle(ctx: Ctx, title: string, alsoReserve = 0): void {
  reserve(ctx, 46 + alsoReserve);
  const barH = 22;
  const barY = ctx.y - barH + 5;

  ctx.page.drawRectangle({
    x: MARGIN,
    y: barY,
    width: CONTENT_W,
    height: barH,
    color: rgb(0.92, 0.945, 0.965),
  });
  // A solid accent edge, so a section start is obvious when skimming.
  ctx.page.drawRectangle({ x: MARGIN, y: barY, width: 3, height: barH, color: ACCENT });

  ctx.page.drawText(safe(title.toUpperCase()), {
    x: MARGIN + 12,
    y: ctx.y - 9,
    size: 9,
    font: ctx.bold,
    color: ACCENT,
  });
  ctx.y -= 29;
}

/** One label/value row, wrapping the value and paginating if needed. */
function drawRow(ctx: Ctx, label: string, value: string): void {
  const size = 9.5;
  const lineH = 12;
  const labelLines = wrap(safe(label), ctx.bold, size, LABEL_W);
  const valueLines = wrap(safe(value) || '-', ctx.regular, size, VALUE_W);
  const rows = Math.max(labelLines.length, valueLines.length);
  const height = rows * lineH + 5;

  reserve(ctx, height);

  labelLines.forEach((line, i) => {
    ctx.page.drawText(line, {
      x: MARGIN,
      y: ctx.y - lineH * (i + 1) + 3,
      size,
      font: ctx.bold,
      color: MUTED,
    });
  });
  valueLines.forEach((line, i) => {
    ctx.page.drawText(line, {
      x: VALUE_X,
      y: ctx.y - lineH * (i + 1) + 3,
      size,
      font: ctx.regular,
      color: INK,
    });
  });

  ctx.y -= height;
  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y + 4 },
    end: { x: PAGE.w - MARGIN, y: ctx.y + 4 },
    thickness: 0.5,
    color: RULE,
  });
}

/** Full-width block used for policy and consent wording. */
function drawStatement(ctx: Ctx, title: string, body: string): void {
  const size = 8.5;
  const lineH = 11;
  const lines = wrap(safe(body), ctx.regular, size, CONTENT_W - 16);
  reserve(ctx, lines.length * lineH + 28);

  ctx.page.drawText(safe(title), {
    x: MARGIN,
    y: ctx.y - 9,
    size: 9,
    font: ctx.bold,
    color: INK,
  });
  ctx.y -= 16;

  lines.forEach((line, i) => {
    ctx.page.drawText(line, {
      x: MARGIN + 8,
      y: ctx.y - lineH * (i + 1) + 3,
      size,
      font: ctx.regular,
      color: MUTED,
    });
  });
  ctx.y -= lines.length * lineH + 8;
}

/** Render one answer, choosing a layout that suits the field type. */
function drawField(ctx: Ctx, f: FieldDef, a: Answers): void {
  if (f.omitFromPdf) return;

  if (f.type === 'statement') {
    drawStatement(ctx, f.label, f.body ?? '');
    return;
  }

  const label = f.pdfLabel ?? f.label;

  if (f.type === 'checkbox') {
    drawRow(ctx, label, a[f.id] === true ? 'Yes, agreed' : 'Not ticked');
    return;
  }

  if (f.type === 'checkboxGroup') {
    const chosen = list(a, f.id);
    let value = chosen.length ? chosen.join(', ') : '-';
    const other = str(a, otherId(f.id));
    if (other) value += ' (' + other + ')';
    drawRow(ctx, label, value);
    return;
  }

  if (f.type === 'signature') return; // Drawn separately, as an image.

  let value = str(a, f.id);
  const other = str(a, otherId(f.id));
  if (other && value === f.otherOption) value = f.otherOption + ': ' + other;
  if ((f.type === 'date' || f.type === 'dateParts') && value) value = formatDate(value);
  drawRow(ctx, label, value);
}

/** The patient's name, whichever form asked for it. */
function patientName(a: Answers): string {
  const parts = [str(a, 'givenNames'), str(a, 'familyName')].filter(Boolean).join(' ');
  return parts || str(a, 'patientName') || str(a, 'signedName') || 'Not given';
}

function patientDob(a: Answers): string {
  const dob = str(a, 'dob');
  return dob ? formatDate(dob) : 'Not given';
}

/**
 * A labelled strip of the identifiers a filing clerk or clinician looks for
 * first, so they are not buried among the answers.
 */
function drawIdentity(ctx: Ctx, a: Answers, completedAt: Date): void {
  const cells = [
    { label: 'PATIENT', value: patientName(a) },
    { label: 'DATE OF BIRTH', value: patientDob(a) },
    {
      label: 'COMPLETED',
      value: completedAt.toLocaleDateString('en-AU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    },
  ];

  const boxH = 36;
  reserve(ctx, boxH + 12);
  const top = ctx.y;
  const boxY = top - boxH;

  ctx.page.drawRectangle({
    x: MARGIN,
    y: boxY,
    width: CONTENT_W,
    height: boxH,
    color: rgb(0.965, 0.975, 0.985),
    borderColor: RULE,
    borderWidth: 0.8,
  });

  // Weight the name column: names are long, dates are not.
  const widths = [CONTENT_W * 0.5, CONTENT_W * 0.25, CONTENT_W * 0.25];
  let x = MARGIN;
  cells.forEach((cell, i) => {
    if (i > 0) {
      ctx.page.drawLine({
        start: { x, y: boxY + 6 },
        end: { x, y: boxY + boxH - 6 },
        thickness: 0.5,
        color: RULE,
      });
    }
    ctx.page.drawText(safe(cell.label), {
      x: x + 12,
      y: top - 14,
      size: 7,
      font: ctx.bold,
      color: MUTED,
    });
    const [line] = wrap(safe(cell.value), ctx.bold, 11, widths[i] - 24);
    ctx.page.drawText(line ?? '', {
      x: x + 12,
      y: top - 28,
      size: 11,
      font: ctx.bold,
      color: INK,
    });
    x += widths[i];
  });

  ctx.y = boxY - 14;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return [
    String(d.getDate()).padStart(2, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    d.getFullYear(),
  ].join('/');
}

async function drawSignature(
  ctx: Ctx,
  dataUrl: string,
  a: Answers,
  completedAt: Date,
): Promise<void> {
  const boxH = 74;
  const footH = 26;
  reserve(ctx, boxH + footH + 22);

  ctx.page.drawText('SIGNATURE', {
    x: MARGIN,
    y: ctx.y - 9,
    size: 7.5,
    font: ctx.bold,
    color: MUTED,
  });
  ctx.y -= 16;

  const boxY = ctx.y - boxH;
  ctx.page.drawRectangle({
    x: MARGIN,
    y: boxY,
    width: CONTENT_W,
    height: boxH,
    borderColor: RULE,
    borderWidth: 0.8,
  });

  try {
    const png = await ctx.doc.embedPng(dataUrl);
    const scale = Math.min((CONTENT_W - 24) / png.width, (boxH - 16) / png.height, 1);
    ctx.page.drawImage(png, {
      x: MARGIN + 12,
      y: boxY + (boxH - png.height * scale) / 2,
      width: png.width * scale,
      height: png.height * scale,
    });
  } catch {
    ctx.page.drawText('(signature could not be rendered)', {
      x: MARGIN + 12,
      y: boxY + boxH / 2,
      size: 9,
      font: ctx.regular,
      color: MUTED,
    });
  }

  /* The printed name and date under the signature, the way a paper form
     carries them, so the mark is attributable without reading it. */
  const halfW = CONTENT_W / 2;
  const rowY = boxY - 4;
  const entries = [
    { label: 'Signed by', value: str(a, 'signedName') || patientName(a) },
    {
      label: 'Date',
      value: completedAt.toLocaleDateString('en-AU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    },
  ];
  entries.forEach((entry, i) => {
    const x = MARGIN + i * halfW;
    ctx.page.drawText(safe(entry.label), {
      x,
      y: rowY - 11,
      size: 7.5,
      font: ctx.bold,
      color: MUTED,
    });
    const [line] = wrap(safe(entry.value), ctx.regular, 10, halfW - 20);
    ctx.page.drawText(line ?? '', {
      x,
      y: rowY - 24,
      size: 10,
      font: ctx.regular,
      color: INK,
    });
  });

  ctx.y = rowY - footH - 8;
}

function drawFooters(ctx: Ctx, completedAt: Date): void {
  const stamp =
    'Completed ' +
    completedAt.toLocaleString('en-AU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  ctx.pages.forEach((page, i) => {
    page.drawLine({
      start: { x: MARGIN, y: MARGIN + 22 },
      end: { x: PAGE.w - MARGIN, y: MARGIN + 22 },
      thickness: 0.5,
      color: RULE,
    });
    page.drawText(safe(stamp), {
      x: MARGIN,
      y: MARGIN + 10,
      size: 8,
      font: ctx.regular,
      color: MUTED,
    });
    const label = 'Page ' + (i + 1) + ' of ' + ctx.pages.length;
    const w = ctx.regular.widthOfTextAtSize(label, 8);
    page.drawText(label, {
      x: PAGE.w - MARGIN - w,
      y: MARGIN + 10,
      size: 8,
      font: ctx.regular,
      color: MUTED,
    });
    const notice = 'Confidential health information';
    const nw = ctx.regular.widthOfTextAtSize(notice, 8);
    page.drawText(notice, {
      x: (PAGE.w - nw) / 2,
      y: MARGIN + 10,
      size: 8,
      font: ctx.regular,
      color: MUTED,
    });
  });
}

/** Build the completed intake PDF and return its bytes. */
export async function generatePdf(form: FormDef, answers: Answers): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const completedAt = new Date();

  const ctx: Ctx = {
    doc,
    page: doc.addPage([PAGE.w, PAGE.h]),
    y: PAGE.h - MARGIN,
    regular,
    bold,
    pages: [],
    running: form.name + '  -  ' + patientName(answers) + '  (DOB ' + patientDob(answers) + ')',
  };
  ctx.pages.push(ctx.page);

  drawHeader(ctx, form.name);
  drawIdentity(ctx, answers, completedAt);
  drawAlerts(ctx, answers);

  for (const section of visibleSections(form, answers)) {
    const fields = visibleFields(section, answers);
    const signatureField = fields.find((f) => f.type === 'signature');
    // Ask for the signature's space up front, so a short closing section is
    // not split across a page break with the signature alone overleaf.
    drawSectionTitle(ctx, section.title, signatureField ? SIGNATURE_BLOCK_H : 0);
    for (const field of fields) {
      drawField(ctx, field, answers);
    }
    if (signatureField) {
      const dataUrl = str(answers, signatureField.id);
      if (dataUrl) await drawSignature(ctx, dataUrl, answers, completedAt);
    }
    ctx.y -= 10;
  }

  drawFooters(ctx, completedAt);

  doc.setTitle(form.name + ' - ' + patientLabel(answers));
  doc.setSubject('Confidential health information');
  doc.setProducer(practice.name);
  doc.setCreationDate(completedAt);

  return doc.save();
}
