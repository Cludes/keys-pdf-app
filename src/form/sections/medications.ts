import { YEAR, str, type SectionDef } from './deps';

/** Screen 7: what the patient takes, and what they react to. */
export const medications: SectionDef = {
  id: 'medications',
  title: 'Medications and allergies',
  fields: [
    {
      id: 'medications',
      label: 'List all medications you take regularly',
      type: 'textarea',
      rows: 4,
      help: 'Include the dose if you know it, and remember inhalers, patches, eye drops and injections.',
      placeholder: 'Metformin 500mg twice a day\nVentolin as needed',
    },
    {
      id: 'supplements',
      label: 'Vitamins, supplements or herbal medicines',
      type: 'textarea',
      rows: 2,
    },
    {
      id: 'hasAllergies',
      label: 'Do you have any allergies?',
      type: 'radio',
      options: ['No known allergies', 'Yes'],
      required: true,
    },
    {
      id: 'allergyDetails',
      label: 'What are you allergic to, and what happens?',
      type: 'textarea',
      rows: 3,
      placeholder: 'Penicillin - rash and swelling\nPeanuts - anaphylaxis',
      showIf: (a) => str(a, 'hasAllergies') === 'Yes',
      required: true,
    },
    {
      id: 'adverseReactions',
      label: 'Have you ever had a bad reaction to an anaesthetic or a vaccine?',
      type: 'textarea',
      rows: 2,
    },
    {
      id: 'immunisationsUpToDate',
      label: 'Are your immunisations up to date?',
      type: 'radio',
      options: ['Yes', 'No', 'Not sure'],
      width: 'half',
    },
    {
      id: 'lastTetanus',
      label: 'Year of your last tetanus booster',
      type: 'text',
      inputMode: 'numeric',
      maxLength: 4,
      pattern: YEAR,
      width: 'quarter',
    },
    {
      id: 'lastFluVaccine',
      label: 'Year of your last flu vaccine',
      type: 'text',
      inputMode: 'numeric',
      maxLength: 4,
      pattern: YEAR,
      width: 'quarter',
    },
  ],
};
