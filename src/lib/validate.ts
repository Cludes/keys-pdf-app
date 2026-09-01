import type { Answers, FieldDef, SectionDef } from '../form/types';
import { isAnswered, otherId, partId } from '../form/types';
import { visibleFields } from '../form/schema';
import { MEDICARE } from '../form/common';

export type Errors = Record<string, string>;

export function validateField(f: FieldDef, a: Answers): string | null {
  if (f.type === 'statement') return null;
  const v = a[f.id];

  /* A dateParts field stores '' until all three boxes make a real date, so a
     partly-typed date has to be reported as a bad date, not a missing one. */
  if (f.type === 'dateParts' && !isAnswered(v)) {
    const typed = (['day', 'month', 'year'] as const).some((p) =>
      isAnswered(a[partId(f.id, p)]),
    );
    if (typed) return 'Enter a complete date, for example 04 09 1978';
    if (f.required) return 'This is required';
    return null;
  }

  if (f.required && !isAnswered(v)) {
    if (f.type === 'checkbox') return 'Please tick this box to continue';
    if (f.type === 'signature') return 'A signature is required';
    return 'This is required';
  }

  // A choice of `otherOption` needs its paired free-text box filled in.
  if (f.otherOption) {
    const picked = Array.isArray(v) ? v.includes(f.otherOption) : v === f.otherOption;
    if (picked && !isAnswered(a[otherId(f.id)])) return 'Please tell us more';
  }

  if (typeof v === 'string' && v.trim() !== '' && f.pattern && !f.pattern.re.test(v.trim())) {
    return f.pattern.message;
  }

  // Medicare numbers carry a check digit, so a typo can be caught here rather
  // than becoming a rejected claim later.
  if (f.pattern === MEDICARE && typeof v === 'string' && v.trim() !== '') {
    if (!MEDICARE.check(v)) return MEDICARE.checkMessage;
  }

  if ((f.type === 'date' || f.type === 'dateParts') && typeof v === 'string' && v !== '') {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return 'Enter a valid date';
    if (d.getTime() > Date.now()) return 'The date cannot be in the future';
    if (d.getFullYear() < 1900) return 'Check the year';
  }

  return null;
}

export function validateSection(s: SectionDef, a: Answers): Errors {
  const errors: Errors = {};
  for (const f of visibleFields(s, a)) {
    const message = validateField(f, a);
    if (message) errors[f.id] = message;
  }
  return errors;
}

/**
 * The errors on a section, in the order the questions appear, so the summary
 * at the top of the screen reads in the same order as the form itself.
 */
export function errorSummary(
  s: SectionDef,
  a: Answers,
  errors: Errors,
): Array<{ id: string; label: string; message: string }> {
  return visibleFields(s, a)
    .filter((f) => f.id in errors)
    .map((f) => ({ id: f.id, label: f.label, message: errors[f.id] }));
}
