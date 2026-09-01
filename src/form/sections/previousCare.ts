import type { SectionDef } from './deps';

/** Screen 5: where the patient was looked after before, and why they are here. */
export const previousCare: SectionDef = {
  id: 'previous-care',
  title: 'Your previous care',
  fields: [
    {
      id: 'previousPractice',
      label: 'Previous doctor or medical practice',
      type: 'text',
      help: 'The name and suburb is enough.',
    },
    {
      id: 'transferRecords',
      label: 'Would you like us to request a copy of your records from them?',
      type: 'radio',
      options: ['Yes, please request them', 'No', 'I will arrange this myself'],
      help: 'The other practice may charge a fee for transferring records.',
    },
    {
      id: 'preferredDoctor',
      label: 'Is there a doctor here you would prefer to see?',
      type: 'text',
      width: 'half',
    },
    {
      id: 'referredBy',
      label: 'How did you hear about us?',
      type: 'select',
      options: [
        'Google or web search',
        'Family or friend',
        'Walked past',
        'Another doctor or specialist',
        'Hospital',
        'Health directory',
        'Social media',
        'Other',
      ],
      otherOption: 'Other',
      width: 'half',
    },
    {
      id: 'visitReason',
      label: 'What would you like to see the doctor about today?',
      type: 'textarea',
      rows: 3,
      help: 'A short note helps us allow enough time. Leave it blank if you would rather discuss it privately.',
    },
  ],
};
