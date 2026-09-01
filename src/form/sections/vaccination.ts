import { YES_NO, yes, type SectionDef } from './deps';

/** Pre-vaccination screening and consent, filled in before the jab. */
export const vaccination: SectionDef = {
  id: 'vaccination',
  title: 'Vaccination',
  intro: 'These questions decide whether it is safe to vaccinate you today.',
  fields: [
    {
      id: 'vaccine',
      label: 'Vaccine you are here for',
      type: 'select',
      options: [
        'Influenza',
        'COVID-19',
        'Tetanus (dTpa)',
        'Shingles (Shingrix)',
        'Pneumococcal',
        'Childhood schedule',
        'Travel vaccine',
        'Other',
      ],
      otherOption: 'Other',
      required: true,
      width: 'half',
    },
    {
      id: 'previousDoses',
      label: 'Doses of this vaccine you have already had',
      type: 'select',
      options: ['None', 'One', 'Two', 'Three or more', 'Not sure'],
      width: 'half',
    },
    {
      id: 'feelingWell',
      label: 'Are you well today, with no fever?',
      type: 'radio',
      options: YES_NO,
      required: true,
      width: 'half',
    },
    {
      id: 'unwellDetails',
      label: 'What is troubling you?',
      type: 'text',
      showIf: (a) => String(a['feelingWell'] ?? '') === 'No',
      required: true,
      width: 'half',
    },
    {
      id: 'vaccineAllergy',
      label: 'Have you ever had a severe reaction to a vaccine, or to eggs or latex?',
      type: 'radio',
      options: YES_NO,
      required: true,
    },
    {
      id: 'vaccineAllergyDetails',
      label: 'What happened, and to which vaccine?',
      type: 'textarea',
      rows: 2,
      showIf: yes('vaccineAllergy'),
      required: true,
    },
    {
      id: 'immuneCompromised',
      label: 'Do you have a weakened immune system, or take steroids or chemotherapy?',
      type: 'radio',
      options: ['No', 'Yes', 'Not sure'],
      required: true,
    },
    {
      id: 'pregnantOrBreastfeeding',
      label: 'Are you pregnant or breastfeeding?',
      type: 'radio',
      options: ['No', 'Pregnant', 'Breastfeeding', 'Not applicable'],
      width: 'half',
    },
    {
      id: 'bleedingDisorder',
      label: 'Do you have a bleeding disorder or take blood thinners?',
      type: 'radio',
      options: YES_NO,
      width: 'half',
    },
    {
      id: 'aftercareStatement',
      label: 'After your vaccination',
      type: 'statement',
      body:
        'Please stay in the waiting room for 15 minutes afterwards so staff can watch for a ' +
        'reaction. A sore arm, tiredness or a mild fever over the next day or two is common. ' +
        'Seek medical help straight away if you have difficulty breathing, swelling of the face ' +
        'or throat, or a fast heartbeat. Vaccinations given here are reported to the Australian ' +
        'Immunisation Register.',
    },
    {
      id: 'consentVaccine',
      label: 'I consent to receiving the vaccine named above.',
      type: 'checkbox',
      required: true,
    },
    {
      id: 'agreeToWait',
      label: 'I agree to wait 15 minutes after my vaccination.',
      type: 'checkbox',
      required: true,
    },
  ],
};
