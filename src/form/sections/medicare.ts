import {
  IRN,
  MEDICARE,
  YES_NO,
  answeredOtherThan,
  chose,
  yes,
  type SectionDef,
} from './deps';

const NONE = 'None of these';

/** Screen 4: how the visit will be funded. */
export const medicare: SectionDef = {
  id: 'medicare',
  title: 'Medicare and cover',
  intro: 'Please copy these from your cards. Reception will sight them at the desk.',
  fields: [
    {
      id: 'hasMedicare',
      label: 'Do you have a Medicare card?',
      type: 'radio',
      options: YES_NO,
      required: true,
    },
    {
      id: 'medicareNumber',
      label: 'Medicare number',
      type: 'text',
      inputMode: 'numeric',
      placeholder: '2123 45670 1',
      pattern: MEDICARE,
      required: true,
      showIf: yes('hasMedicare'),
      width: 'half',
    },
    {
      id: 'medicareIrn',
      label: 'Reference number',
      help: 'The single digit printed beside your name.',
      type: 'text',
      inputMode: 'numeric',
      maxLength: 1,
      pattern: IRN,
      required: true,
      showIf: yes('hasMedicare'),
      width: 'quarter',
    },
    {
      id: 'medicareExpiry',
      label: 'Valid to',
      type: 'text',
      placeholder: 'MM/YYYY',
      showIf: yes('hasMedicare'),
      width: 'quarter',
    },
    {
      id: 'concessionCards',
      label: 'Do you hold any of these cards?',
      type: 'checkboxGroup',
      options: [
        'Pensioner Concession Card',
        'Health Care Card',
        'Commonwealth Seniors Health Card',
        'DVA card',
        'Registered for the Medicare Safety Net',
        NONE,
      ],
    },
    {
      id: 'concessionNumber',
      label: 'Concession card number and expiry',
      type: 'text',
      showIf: (a) => {
        const v = a['concessionCards'];
        return Array.isArray(v) && v.some((o) => o !== NONE);
      },
      width: 'half',
    },
    {
      id: 'dvaColour',
      label: 'DVA card colour',
      type: 'select',
      options: ['Gold', 'White', 'Orange'],
      showIf: chose('concessionCards', 'DVA card'),
      width: 'half',
    },
    {
      id: 'privateHealth',
      label: 'Do you have private health insurance?',
      type: 'radio',
      options: YES_NO,
      width: 'half',
    },
    {
      id: 'privateFund',
      label: 'Fund and membership number',
      type: 'text',
      showIf: yes('privateHealth'),
      width: 'half',
    },
    {
      id: 'claimType',
      label: 'Is this visit related to any of the following?',
      type: 'radio',
      options: [
        'No, a regular visit',
        'Workers compensation or WorkCover',
        'Motor vehicle accident (TAC)',
        'Third party or insurance claim',
        'Department of Veterans Affairs',
      ],
      help: 'These are billed differently, so please mention it to reception.',
    },
    {
      id: 'claimDetails',
      label: 'Claim number and employer or insurer details',
      type: 'textarea',
      rows: 2,
      showIf: answeredOtherThan('claimType', 'No, a regular visit'),
      required: true,
    },
  ],
};
