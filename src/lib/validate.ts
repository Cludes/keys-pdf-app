import type { Answers, FieldDef, SectionDef } from '../form/types';
import { isAnswered, otherId } from '../form/types';
import { visibleFields } from '../form/schema';

export type Errors = Record<string, string>;

export function validateField(f: FieldDef, a: Answers): string | null {
  if (f.type === 'statement') return null;
  const v = a[f.id];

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

  if (f.type === 'date' && typeof v === 'string' && v !== '') {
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
