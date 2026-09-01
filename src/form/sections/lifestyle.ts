import { answeredOtherThan, str, type SectionDef } from './deps';

/** Screen 8: the preventive-health questions. */
export const lifestyle: SectionDef = {
  id: 'lifestyle',
  title: 'Lifestyle',
  intro:
    'These help your doctor with preventive health checks. Answer only what you are comfortable with.',
  fields: [
    {
      id: 'smoking',
      label: 'Do you smoke or vape?',
      type: 'radio',
      options: ['Never smoked', 'Ex-smoker', 'Yes, cigarettes', 'Yes, vaping', 'Yes, both'],
    },
    {
      id: 'smokingDetail',
      label: 'How much, and for how long?',
      type: 'text',
      showIf: (a) => {
        const v = str(a, 'smoking');
        return v.startsWith('Yes') || v === 'Ex-smoker';
      },
    },
    {
      id: 'alcohol',
      label: 'How often do you drink alcohol?',
      type: 'radio',
      options: ['Never', 'Monthly or less', 'Weekly', 'Several times a week', 'Daily'],
    },
    {
      id: 'alcoholAmount',
      label: 'Standard drinks on a typical drinking day',
      type: 'text',
      inputMode: 'numeric',
      showIf: answeredOtherThan('alcohol', 'Never'),
      width: 'half',
    },
    {
      id: 'recreationalDrugs',
      label: 'Do you use any recreational or non-prescribed drugs?',
      type: 'radio',
      options: ['No', 'Yes', 'Prefer not to say'],
      help: 'This is confidential, and it helps us avoid dangerous interactions with prescriptions.',
      width: 'half',
    },
    {
      id: 'exercise',
      label: 'How much exercise do you get in a usual week?',
      type: 'radio',
      options: [
        'None',
        'Less than 30 minutes',
        '30 minutes to 2 hours',
        '2 to 5 hours',
        'More than 5 hours',
      ],
    },
    { id: 'heightCm', label: 'Height (cm)', type: 'number', inputMode: 'numeric', width: 'quarter' },
    { id: 'weightKg', label: 'Weight (kg)', type: 'number', inputMode: 'decimal', width: 'quarter' },
    {
      id: 'livingSituation',
      label: 'Who do you live with?',
      type: 'select',
      options: [
        'Alone',
        'With partner',
        'With family',
        'Share house',
        'Residential care',
        'Prefer not to say',
      ],
      width: 'third',
    },
    {
      id: 'feelingSafe',
      label: 'Do you feel safe at home?',
      type: 'radio',
      options: ['Yes', 'No', 'Prefer not to answer here'],
      help: 'You can also raise this privately with your doctor at any time.',
    },
  ],
};
