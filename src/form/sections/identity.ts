import { STATES, POSTCODE, AU_PHONE, type SectionDef } from './deps';

/**
 * Shared building block: who the patient is.
 *
 * Used by every short form, so a change here applies to all of them at once.
 * The long registration form uses its own fuller `patient` and `contact`
 * modules instead.
 */
export const identity: SectionDef = {
  id: 'identity',
  title: 'Your details',
  fields: [
    { id: 'patientName', label: 'Full name', type: 'text', required: true, width: 'half' },
    {
      id: 'dob',
      label: 'Date of birth',
      type: 'dateParts',
      required: true,
      help: 'For example 04 09 1978.',
      width: 'half',
    },
    {
      id: 'addressStreet',
      label: 'Street address',
      type: 'text',
      required: true,
      placeholder: '14 Plenty Road',
    },
    { id: 'addressSuburb', label: 'Suburb', type: 'text', required: true, width: 'half' },
    {
      id: 'addressState',
      label: 'State',
      type: 'select',
      options: STATES,
      required: true,
      width: 'third',
    },
    {
      id: 'addressPostcode',
      label: 'Postcode',
      type: 'text',
      required: true,
      inputMode: 'numeric',
      maxLength: 4,
      pattern: POSTCODE,
      width: 'third',
    },
    {
      id: 'mobile',
      label: 'Mobile number',
      type: 'tel',
      inputMode: 'tel',
      pattern: AU_PHONE,
      width: 'half',
    },
    {
      id: 'allergies',
      label: 'Allergies or alerts',
      type: 'text',
      placeholder: 'Penicillin, latex, none known',
      help: 'Anything staff should know before treating you.',
      width: 'half',
    },
  ],
};
