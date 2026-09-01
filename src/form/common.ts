/**
 * Pieces shared by more than one section module: validation patterns, option
 * lists that recur, and the predicates used by conditional questions.
 *
 * If you only want to change the wording of a question, you want a file in
 * `sections/` instead. This file is for things several sections depend on.
 */

import type { Answers } from './types';
import { str } from './types';

/* Validation patterns ----------------------------------------------------- */

export const AU_PHONE = {
  re: /^[0-9+()\s-]{8,20}$/,
  message: 'Enter a phone number, for example 0412 345 678',
};

export const EMAIL = {
  re: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  message: 'Enter a valid email address',
};

export const POSTCODE = { re: /^\d{4}$/, message: 'Postcode is 4 digits' };

export const IRN = {
  re: /^\d$/,
  message: 'The reference number is the single digit beside your name',
};

export const YEAR = {
  re: /^(19|20)\d{2}$/,
  message: 'Enter a 4 digit year, for example 2019',
};

/**
 * Medicare card numbers carry a check digit, so a mistyped number can be
 * caught here rather than becoming a rejected claim weeks later.
 *
 * The first 8 digits are weighted 1,3,7,9,1,3,7,9; the sum modulo 10 is the
 * 9th digit. The 10th digit is the card issue number and is not part of the
 * check.
 */
export const MEDICARE = {
  re: /^\d{4}\s?\d{5}\s?\d$/,
  message: 'Medicare number is 10 digits, as printed on the card',
  check: (value: string) => {
    const digits = value.replace(/\s/g, '');
    if (digits.length !== 10) return false;
    const weights = [1, 3, 7, 9, 1, 3, 7, 9];
    let sum = 0;
    for (let i = 0; i < 8; i++) sum += Number(digits[i]) * weights[i];
    return sum % 10 === Number(digits[8]);
  },
  checkMessage: 'Please check the Medicare number - those digits do not add up',
};

/* Option lists ------------------------------------------------------------ */

export const YES_NO = ['Yes', 'No'];

export const STATES = ['VIC', 'NSW', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT'];

/* Predicates for conditional questions ------------------------------------ */

/** Show a question only when another was answered "Yes". */
export const yes = (id: string) => (a: Answers) => str(a, id) === 'Yes';

/** Show a question only when a specific option was ticked in a checkbox group. */
export const chose = (id: string, option: string) => (a: Answers) => {
  const v = a[id];
  return Array.isArray(v) && v.includes(option);
};

/** Show a question only when another has an answer other than the ones given. */
export const answeredOtherThan =
  (id: string, ...exclude: string[]) =>
  (a: Answers) => {
    const v = str(a, id);
    return v !== '' && !exclude.includes(v);
  };

/** True when the date of birth entered is under 18 years ago. */
export const isMinor = (a: Answers) => {
  const dob = str(a, 'dob');
  if (!dob) return false;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return false;
  const years = (Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000);
  return years >= 0 && years < 18;
};

/** Gates the questions that only apply to patients recorded female at birth. */
export const female = (a: Answers) => str(a, 'sexAtBirth') === 'Female';
