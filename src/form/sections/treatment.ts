import type { SectionDef } from './deps';

/** What was done today. The body of the one-page treatment record. */
export const treatment: SectionDef = {
  id: 'treatment',
  title: 'Treatment record',
  fields: [
    {
      id: 'procedure',
      label: 'Procedure or treatment performed',
      type: 'textarea',
      rows: 3,
      required: true,
      help: 'What was done today.',
    },
    { id: 'procedureDate', label: 'Date performed', type: 'dateParts', width: 'half' },
    {
      id: 'clinician',
      label: 'Performed by',
      type: 'text',
      placeholder: 'Name of the doctor or nurse',
      width: 'half',
    },
    {
      id: 'notes',
      label: 'Notes or aftercare advice',
      type: 'textarea',
      rows: 2,
    },
  ],
};
