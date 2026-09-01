/**
 * Helpers for reading an assembled form.
 *
 * The forms themselves live in `forms/index.ts`, built from the modules in
 * `sections/`. Nothing here knows about any particular question.
 */

import type { Answers, FormDef, SectionDef } from './types';
import { str } from './types';

export { forms, formById } from './forms';

/** Sections of this form that apply to the current answers. */
export const visibleSections = (form: FormDef, a: Answers): SectionDef[] =>
  form.sections.filter((s) => (s.showIf ? s.showIf(a) : true));

/** Fields within a section that apply to the current answers. */
export const visibleFields = (s: SectionDef, a: Answers) =>
  s.fields.filter((f) => (f.showIf ? f.showIf(a) : true));

/** Every visible field across the form, ignoring section boundaries. */
export const allVisibleFields = (form: FormDef, a: Answers) =>
  visibleSections(form, a).flatMap((s) => visibleFields(s, a));

/**
 * Filename-safe patient name. Forms name this field differently, so try the
 * ones in use before giving up.
 */
export const patientLabel = (a: Answers): string => {
  const combined = [str(a, 'familyName'), str(a, 'givenNames')].filter(Boolean).join('-');
  const name = combined || str(a, 'patientName') || str(a, 'signedName');
  return name.trim().replace(/\s+/g, '-').replace(/[^A-Za-z0-9-]+/g, '') || 'patient';
};
