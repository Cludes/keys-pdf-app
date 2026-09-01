/**
 * Form model. Every question in the intake form is described by a FieldDef in
 * `schema.ts` - the renderer, the validator and the PDF writer all read from
 * that one source, so adding or changing a question means editing one file.
 */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'date'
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
  /** Layout width on the tablet grid. Defaults to 'full'. */
  width?: 'full' | 'half' | 'third';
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
