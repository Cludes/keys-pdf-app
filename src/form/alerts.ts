/**
 * The things a clinician or receptionist must not have to hunt for.
 *
 * These are printed in a box at the top of page 1 of the PDF. They are also
 * still answered in full further down - this is a summary, not a substitute.
 *
 * To change what gets flagged, edit the rules below. Each rule reads the
 * answers and returns a line to print, or null for nothing to flag.
 */

import type { Answers } from './types';
import { str } from './types';

export interface Alert {
  /** Printed in bold at the start of the line. */
  label: string;
  /** The detail after the label. */
  detail: string;
  /** Urgent alerts print in red; the rest print in the accent colour. */
  urgent?: boolean;
}

type Rule = (a: Answers) => Alert | null;

/** Collapse a multi-line answer onto one line for the summary box. */
const oneLine = (value: string) => value.split('\n').join('; ').trim();

const rules: Rule[] = [
  // The short forms record allergies in one free-text field.
  (a) => {
    const noted = oneLine(str(a, 'allergies'));
    const saysNone = /^(no|none|nil|n\/a|nkda)\b/i.test(noted);
    return noted && !saysNone ? { label: 'Allergies', detail: noted, urgent: true } : null;
  },

  (a) =>
    str(a, 'hasAllergies') === 'Yes'
      ? {
          label: 'Allergies',
          detail: oneLine(str(a, 'allergyDetails')) || 'Yes - see the form',
          urgent: true,
        }
      : null,

  (a) => {
    const reaction = oneLine(str(a, 'adverseReactions'));
    return reaction
      ? { label: 'Adverse reaction history', detail: reaction, urgent: true }
      : null;
  },

  (a) => {
    const state = str(a, 'pregnant');
    return state === 'Pregnant' || state === 'Both' || state === 'Not sure'
      ? { label: 'Pregnancy', detail: state === 'Not sure' ? 'Possible - not sure' : state, urgent: true }
      : null;
  },

  (a) =>
    str(a, 'interpreter') === 'Yes'
      ? {
          label: 'Interpreter required',
          detail: str(a, 'interpreterLanguage') || 'Language not stated',
        }
      : null,

  (a) => {
    const needs = oneLine(str(a, 'accessibility'));
    return needs ? { label: 'Access needs', detail: needs } : null;
  },

  (a) =>
    str(a, 'atsi').startsWith('Yes')
      ? { label: 'Aboriginal or Torres Strait Islander', detail: str(a, 'atsi').replace('Yes, ', '') }
      : null,

  (a) => {
    const reaction = oneLine(str(a, 'vaccineAllergyDetails'));
    return reaction ? { label: 'Vaccine reaction history', detail: reaction, urgent: true } : null;
  },

  (a) => {
    const thinners = str(a, 'takingBloodThinners');
    const detail = oneLine(str(a, 'bloodThinnerDetails'));
    return thinners === 'Yes' || thinners === 'Not sure'
      ? { label: 'Blood thinners', detail: detail || thinners, urgent: true }
      : null;
  },

  (a) =>
    str(a, 'feelingSafe') === 'No'
      ? { label: 'Safety at home', detail: 'Patient answered no - follow up privately', urgent: true }
      : null,

  (a) => {
    const claim = str(a, 'claimType');
    return claim && claim !== 'No, a regular visit'
      ? { label: 'Billing', detail: claim }
      : null;
  },
];

/** Every alert raised by the current answers, urgent ones first. */
export function collectAlerts(a: Answers): Alert[] {
  const found = rules.map((rule) => rule(a)).filter((x): x is Alert => x !== null);
  return [...found.filter((x) => x.urgent), ...found.filter((x) => !x.urgent)];
}
