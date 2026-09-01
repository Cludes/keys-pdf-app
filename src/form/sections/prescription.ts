import { yes, type SectionDef } from './deps';

/** Repeat prescription request, dropped at reception rather than booked in. */
export const prescription: SectionDef = {
  id: 'prescription',
  title: 'Your request',
  intro: 'Repeat scripts are not issued on the spot. Allow two working days.',
  fields: [
    {
      id: 'medicationsRequested',
      label: 'Medications you need',
      type: 'textarea',
      rows: 4,
      required: true,
      help: 'One per line, with the strength if you know it.',
      placeholder: 'Metformin 500mg\nVentolin inhaler',
    },
    {
      id: 'usualDoctor',
      label: 'Doctor who usually prescribes these',
      type: 'text',
      width: 'half',
    },
    {
      id: 'lastReview',
      label: 'When were you last seen about these?',
      type: 'select',
      options: [
        'Within the last 3 months',
        '3 to 6 months ago',
        '6 to 12 months ago',
        'More than a year ago',
        'Not sure',
      ],
      required: true,
      width: 'half',
    },
    {
      id: 'anyChanges',
      label: 'Has anything changed since your last visit?',
      type: 'radio',
      options: ['No', 'Yes'],
      required: true,
      help: 'New symptoms, side effects, other medications, a hospital stay, or pregnancy.',
    },
    {
      id: 'changeDetails',
      label: 'What has changed?',
      type: 'textarea',
      rows: 2,
      showIf: yes('anyChanges'),
      required: true,
    },
    {
      id: 'collection',
      label: 'How would you like the script?',
      type: 'radio',
      options: [
        'Collect from reception',
        'Send electronically to my phone',
        'Send to my pharmacy',
      ],
      required: true,
    },
    {
      id: 'pharmacy',
      label: 'Which pharmacy?',
      type: 'text',
      placeholder: 'Name and suburb',
      showIf: (a) => String(a['collection'] ?? '') === 'Send to my pharmacy',
      required: true,
    },
    {
      id: 'feeStatement',
      label: 'Fees',
      type: 'statement',
      body:
        'A fee applies to prescriptions issued without a consultation, and it is not claimable ' +
        'from Medicare. Your doctor may decline the request and ask you to book an appointment ' +
        'instead, which is usually because the medication needs review.',
    },
    {
      id: 'acceptScriptFee',
      label: 'I understand a fee applies and that the request may be declined.',
      type: 'checkbox',
      required: true,
    },
  ],
};
