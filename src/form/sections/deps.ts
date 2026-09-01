/**
 * Everything a section module is likely to need, in one import.
 *
 *   import { YES_NO, yes, type SectionDef } from './deps';
 *
 * Keeping it to a single line means a new section can be written by copying an
 * existing one without hunting for the right paths.
 */

export type { SectionDef, FieldDef, Answers } from '../types';
export { str, list, bool } from '../types';
export {
  AU_PHONE,
  EMAIL,
  POSTCODE,
  IRN,
  YEAR,
  MEDICARE,
  YES_NO,
  STATES,
  yes,
  chose,
  answeredOtherThan,
  isMinor,
  female,
} from '../common';
