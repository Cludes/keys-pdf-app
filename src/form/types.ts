/**
 * Form model. Every question in the intake form is described by a FieldDef in
 * `schema.ts` - the renderer, the validator and the PDF writer all read from
 * that one source, so adding or changing a question means editing one file.
 */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'date'
  | 'dateParts'
  | 'tel'
  | 'email'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'checkboxGroup'
  | 'signature'
  | 'statement';

export type AnswerValue = string | string[] | boolean;
export type Answers = Record<string, AnswerValue>;

export interface FieldDef {
  id: string;
  /** Question text shown on the tablet. */
  label: string;
  type: FieldType;
  /** Smaller grey text under the label. */
  help?: string;
  placeholder?: string;
  required?: boolean;
  /** Choices for select / radio / checkboxGroup. */
  options?: string[];
  /** Adds a free-text box when one of these options is chosen. */
  otherOption?: string;
  rows?: number;
  maxLength?: number;
  inputMode?: 'text' | 'numeric' | 'tel' | 'email' | 'decimal';
  /**
   * Width on the 12 column grid: full (12), half (6), third (4), quarter (3).
   * Widths in a row should add up to 12 so the row lines up.
   */
  width?: 'full' | 'half' | 'third' | 'quarter';
  /** Extra format check, run only when the field has a value. */
  pattern?: { re: RegExp; message: string };
  /** Body copy for `statement` fields (policy and consent wording). */
  body?: string;
  /** Show this question only when the predicate passes. */
  showIf?: (a: Answers) => boolean;
  /** Shorter label used in the generated PDF, when the on-screen one is long. */
  pdfLabel?: string;
  /** Keep this answer out of the PDF (used for UI-only helpers). */
  omitFromPdf?: boolean;
}

/** One form the kiosk offers: an ordered list of section modules. */
export interface FormDef {
  id: string;
  /** Shown on the hero page card and in the PDF header. */
  name: string;
  /** One line under the name on the card. */
  blurb: string;
  /** Rough minutes to complete, shown on the card. */
  minutes: number;
  sections: SectionDef[];
}

export interface SectionDef {
  id: string;
  title: string;
  intro?: string;
  fields: FieldDef[];
  showIf?: (a: Answers) => boolean;
}

/** Read an answer as a string, whatever it was stored as. */
export const str = (a: Answers, id: string): string => {
  const v = a[id];
  if (v === undefined || v === null) return '';
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return v;
};

export const bool = (a: Answers, id: string): boolean => a[id] === true;

export const list = (a: Answers, id: string): string[] => {
  const v = a[id];
  return Array.isArray(v) ? v : [];
};

/** True when a field has been answered (used by required-validation). */
export const isAnswered = (v: AnswerValue | undefined): boolean => {
  if (v === undefined || v === null) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'boolean') return v === true;
  return v.trim() !== '';
};

/** Text field id that pairs with a field's `otherOption`. */
export const otherId = (id: string) => id + '__other';

/**
 * A `dateParts` field is entered as three boxes but stored as one ISO date, so
 * validation, the review screen and the PDF treat it exactly like a `date`.
 * The raw boxes are kept alongside it so a half-typed date survives a redraw.
 */
export const partId = (id: string, part: 'day' | 'month' | 'year') => id + '__' + part;

/** Build the ISO value for a dateParts field, or '' when it is incomplete. */
export const isoFromParts = (day: string, month: string, year: string): string => {
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (!day || !month || !year) return '';
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(y)) return '';
  if (d < 1 || d > 31 || m < 1 || m > 12 || year.length !== 4) return '';
  const iso =
    String(y).padStart(4, '0') +
    '-' +
    String(m).padStart(2, '0') +
    '-' +
    String(d).padStart(2, '0');
  // Reject dates that do not exist, such as 31 February. Parse as UTC and
  // compare in UTC: parsing local midnight and reading the UTC day is a day
  // out for anyone east of Greenwich.
  const parsed = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.getUTCDate() !== d) return '';
  if (parsed.getUTCMonth() + 1 !== m || parsed.getUTCFullYear() !== y) return '';
  return iso;
};
