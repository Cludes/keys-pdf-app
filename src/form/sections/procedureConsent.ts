import { YES_NO, yes, type SectionDef } from './deps';

/** Consent for a specific procedure, taken before it is carried out. */
export const procedureConsent: SectionDef = {
  id: 'procedure-consent',
  title: 'The procedure',
  intro: 'Your doctor will go through this with you before you sign.',
  fields: [
    {
      id: 'procedureName',
      label: 'Procedure you are consenting to',
      type: 'text',
      required: true,
      placeholder: 'Skin lesion excision, iron infusion, IUD insertion',
    },
    {
      id: 'procedureReason',
      label: 'Why it is being done',
      type: 'textarea',
      rows: 2,
    },
    {
      id: 'procedureClinician',
      label: 'Doctor performing it',
      type: 'text',
      width: 'half',
    },
    {
      id: 'anaesthetic',
      label: 'Anaesthetic',
      type: 'radio',
      options: ['None', 'Local anaesthetic', 'Local with sedation'],
      width: 'half',
    },
    {
      id: 'risksStatement',
      label: 'What you are agreeing to',
      type: 'statement',
      body:
        'No procedure is completely without risk. Common risks include bleeding, bruising, ' +
        'infection, pain and scarring, and the procedure may need to be repeated or may not fully ' +
        'resolve the problem. Your doctor will explain the risks that apply to you, any ' +
        'alternatives including doing nothing, and what recovery involves. You may withdraw your ' +
        'consent at any time before the procedure starts.',
    },
    {
      id: 'risksExplained',
      label: 'The risks, benefits and alternatives were explained to me.',
      type: 'checkbox',
      required: true,
    },
    {
      id: 'questionsAnswered',
      label: 'I had the chance to ask questions and they were answered.',
      type: 'checkbox',
      required: true,
    },
    {
      id: 'takingBloodThinners',
      label: 'Are you taking blood thinners, or do you have a bleeding disorder?',
      type: 'radio',
      options: ['No', 'Yes', 'Not sure'],
      required: true,
      width: 'half',
    },
    {
      id: 'bloodThinnerDetails',
      label: 'Which medication?',
      type: 'text',
      showIf: (a) => String(a['takingBloodThinners'] ?? '') === 'Yes',
      required: true,
      width: 'half',
    },
    {
      id: 'hadReactionBefore',
      label: 'Have you ever reacted badly to a local anaesthetic?',
      type: 'radio',
      options: YES_NO,
      width: 'half',
    },
    {
      id: 'reactionDetails',
      label: 'What happened?',
      type: 'text',
      showIf: yes('hadReactionBefore'),
      required: true,
      width: 'half',
    },
    {
      id: 'consentProcedure',
      label: 'I consent to this procedure being carried out.',
      type: 'checkbox',
      required: true,
    },
  ],
};
