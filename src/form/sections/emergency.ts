import { AU_PHONE, YES_NO, isMinor, yes, type SectionDef } from './deps';

/** Screen 3: next of kin, carer, and the guardian if the patient is a child. */
export const emergency: SectionDef = {
  id: 'emergency',
  title: 'Emergency contact',
  intro: 'Someone we can call if we cannot reach you, or in an emergency.',
  fields: [
    { id: 'ecName', label: 'Full name', type: 'text', required: true, width: 'half' },
    {
      id: 'ecRelationship',
      label: 'Relationship to you',
      type: 'text',
      required: true,
      placeholder: 'Partner, parent, friend',
      width: 'half',
    },
    {
      id: 'ecPhone',
      label: 'Phone number',
      type: 'tel',
      required: true,
      inputMode: 'tel',
      pattern: AU_PHONE,
      width: 'half',
    },
    {
      id: 'ecAlternatePhone',
      label: 'Alternate phone',
      type: 'tel',
      inputMode: 'tel',
      pattern: AU_PHONE,
      width: 'half',
    },
    {
      id: 'ecMayDiscuss',
      label: 'May we discuss your health information with this person?',
      type: 'radio',
      options: ['Yes', 'No', 'Only in an emergency'],
      required: true,
    },
    {
      id: 'hasCarer',
      label: 'Do you have a carer, guardian or nominated decision maker?',
      type: 'radio',
      options: YES_NO,
    },
    {
      id: 'carerDetails',
      label: 'Their name, relationship and phone number',
      type: 'textarea',
      rows: 2,
      showIf: yes('hasCarer'),
      required: true,
    },
    {
      id: 'guardianName',
      label: 'Parent or guardian completing this form',
      type: 'text',
      help: 'Asked because the date of birth entered is under 18.',
      showIf: isMinor,
      required: true,
      width: 'half',
    },
    {
      id: 'guardianRelationship',
      label: 'Relationship to the patient',
      type: 'text',
      showIf: isMinor,
      required: true,
      width: 'half',
    },
  ],
};
