import type { SectionDef, Answers } from './types';
import { str } from './types';
import { practice } from '../config';

/* Shared validation patterns -------------------------------------------- */

const AU_PHONE = {
  re: /^[0-9+()\s-]{8,20}$/,
  message: 'Enter a phone number, for example 0412 345 678',
};
const EMAIL = {
  re: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  message: 'Enter a valid email address',
};
const POSTCODE = { re: /^\d{4}$/, message: 'Postcode is 4 digits' };
const MEDICARE = {
  re: /^\d{4}\s?\d{5}\s?\d$/,
  message: 'Medicare number is 10 digits, as printed on the card',
};
const IRN = {
  re: /^\d$/,
  message: 'The reference number is the single digit beside your name',
};

const YES_NO = ['Yes', 'No'];
const STATES = ['VIC', 'NSW', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT'];

/* Predicates used by conditional questions -------------------------------- */

const yes = (id: string) => (a: Answers) => str(a, id) === 'Yes';

const isMinor = (a: Answers) => {
  const dob = str(a, 'dob');
  if (!dob) return false;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return false;
  const years = (Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000);
  return years >= 0 && years < 18;
};

const chose = (id: string, option: string) => (a: Answers) => {
  const v = a[id];
  return Array.isArray(v) && v.includes(option);
};

const female = (a: Answers) => str(a, 'sexAtBirth') === 'Female';

/* ------------------------------------------------------------------------ *
 * The form. Each section is one screen on the tablet.
 * ------------------------------------------------------------------------ */

export const sections: SectionDef[] = [
  /* 1 ------------------------------------------------------------------ */
  {
    id: 'patient',
    title: 'Your details',
    intro: 'Please use your full legal name, as it appears on your Medicare card.',
    fields: [
      {
        id: 'title',
        label: 'Title',
        type: 'select',
        options: ['Mr', 'Mrs', 'Ms', 'Miss', 'Mx', 'Dr', 'Prof', 'Master'],
        width: 'third',
      },
      { id: 'familyName', label: 'Family name', type: 'text', required: true, width: 'third' },
      { id: 'givenNames', label: 'Given name(s)', type: 'text', required: true, width: 'third' },
      {
        id: 'preferredName',
        label: 'Preferred name',
        type: 'text',
        help: 'What would you like our staff to call you?',
        width: 'half',
      },
      {
        id: 'previousName',
        label: 'Any previous or maiden name',
        type: 'text',
        help: 'Helps us find records held under a different name.',
        width: 'half',
      },
      { id: 'dob', label: 'Date of birth', type: 'date', required: true, width: 'half' },
      {
        id: 'sexAtBirth',
        label: 'Sex recorded at birth',
        type: 'radio',
        options: ['Female', 'Male', 'Intersex or indeterminate', 'Prefer not to say'],
        required: true,
        help: 'Some screening programs and test reference ranges depend on this.',
      },
      {
        id: 'genderIdentity',
        label: 'Gender identity',
        type: 'radio',
        options: ['Woman', 'Man', 'Non-binary', 'I use a different term', 'Prefer not to say'],
        otherOption: 'I use a different term',
      },
      {
        id: 'pronouns',
        label: 'Pronouns',
        type: 'text',
        placeholder: 'she/her, he/him, they/them',
        width: 'half',
      },
      {
        id: 'maritalStatus',
        label: 'Marital status',
        type: 'select',
        options: [
          'Single',
          'Married',
          'De facto',
          'Separated',
          'Divorced',
          'Widowed',
          'Prefer not to say',
        ],
        width: 'half',
      },
      { id: 'occupation', label: 'Occupation', type: 'text', width: 'half' },
      {
        id: 'countryOfBirth',
        label: 'Country of birth',
        type: 'text',
        placeholder: 'Australia',
        width: 'half',
      },
      {
        id: 'atsi',
        label: 'Are you of Aboriginal or Torres Strait Islander origin?',
        type: 'radio',
        options: [
          'No',
          'Yes, Aboriginal',
          'Yes, Torres Strait Islander',
          'Yes, both Aboriginal and Torres Strait Islander',
          'Prefer not to say',
        ],
        required: true,
        help: 'We ask everyone. It lets us offer health checks and programs you may be eligible for.',
      },
      {
        id: 'languageAtHome',
        label: 'Main language spoken at home',
        type: 'text',
        placeholder: 'English',
        width: 'half',
      },
      {
        id: 'interpreter',
        label: 'Do you need an interpreter?',
        type: 'radio',
        options: YES_NO,
        width: 'half',
      },
      {
        id: 'interpreterLanguage',
        label: 'Which language?',
        type: 'text',
        showIf: yes('interpreter'),
        required: true,
        width: 'half',
      },
      {
        id: 'accessibility',
        label: 'Do you have any access or communication needs we should know about?',
        type: 'textarea',
        rows: 2,
        placeholder: 'Wheelchair access, hearing loop, Auslan, low vision, support person...',
      },
    ],
  },

  /* 2 ------------------------------------------------------------------ */
  {
    id: 'contact',
    title: 'Contact details',
    intro: 'We use these to confirm appointments and to let you know about results.',
    fields: [
      { id: 'addressStreet', label: 'Street address', type: 'text', required: true },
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
        id: 'postalDifferent',
        label: 'Is your postal address different?',
        type: 'radio',
        options: YES_NO,
        width: 'half',
      },
      {
        id: 'postalAddress',
        label: 'Postal address',
        type: 'textarea',
        rows: 2,
        showIf: yes('postalDifferent'),
        required: true,
      },
      {
        id: 'mobile',
        label: 'Mobile number',
        type: 'tel',
        required: true,
        inputMode: 'tel',
        pattern: AU_PHONE,
        width: 'half',
      },
      {
        id: 'homePhone',
        label: 'Home or work phone',
        type: 'tel',
        inputMode: 'tel',
        pattern: AU_PHONE,
        width: 'half',
      },
      { id: 'email', label: 'Email address', type: 'email', inputMode: 'email', pattern: EMAIL },
      {
        id: 'preferredContact',
        label: 'Best way to contact you',
        type: 'radio',
        options: ['Mobile call', 'SMS', 'Email', 'Home or work phone'],
        required: true,
      },
      {
        id: 'contactRestrictions',
        label: 'Is there anything we should avoid when contacting you?',
        type: 'textarea',
        rows: 2,
        help: 'For example, do not leave a voicemail, or do not contact me at work.',
      },
      {
        id: 'smsReminders',
        label: 'Send me SMS appointment reminders',
        type: 'checkbox',
        help: 'Sent the day before your appointment.',
      },
    ],
  },

  /* 3 ------------------------------------------------------------------ */
  {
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
  },

  /* 4 ------------------------------------------------------------------ */
  {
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
        placeholder: '1234 56789 0',
        pattern: MEDICARE,
        required: true,
        showIf: yes('hasMedicare'),
        width: 'half',
      },
      {
        id: 'medicareIrn',
        label: 'Reference number',
        type: 'text',
        help: 'The single digit printed beside your name.',
        inputMode: 'numeric',
        maxLength: 1,
        pattern: IRN,
        required: true,
        showIf: yes('hasMedicare'),
        width: 'third',
      },
      {
        id: 'medicareExpiry',
        label: 'Valid to',
        type: 'text',
        placeholder: 'MM/YYYY',
        showIf: yes('hasMedicare'),
        width: 'third',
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
          'None of these',
        ],
      },
      {
        id: 'concessionNumber',
        label: 'Concession card number and expiry',
        type: 'text',
        showIf: (a) => {
          const v = a['concessionCards'];
          return Array.isArray(v) && v.some((o) => o !== 'None of these');
        },
        width: 'half',
      },
      {
        id: 'dvaColour',
        label: 'DVA card colour',
        type: 'select',
        options: ['Gold', 'White', 'Orange'],
        showIf: chose('concessionCards', 'DVA card'),
        width: 'third',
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
        showIf: (a) => {
          const v = str(a, 'claimType');
          return v !== '' && v !== 'No, a regular visit';
        },
        required: true,
      },
    ],
  },

  /* 5 ------------------------------------------------------------------ */
  {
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
  },

  /* 6 ------------------------------------------------------------------ */
  {
    id: 'medical',
    title: 'Medical history',
    intro: 'Tick anything that applies to you, now or in the past.',
    fields: [
      {
        id: 'conditions',
        label: 'Have you been diagnosed with any of these?',
        type: 'checkboxGroup',
        options: [
          'High blood pressure',
          'High cholesterol',
          'Diabetes',
          'Heart disease',
          'Stroke',
          'Asthma',
          'Emphysema or COPD',
          'Cancer',
          'Epilepsy or seizures',
          'Thyroid problems',
          'Kidney disease',
          'Liver disease or hepatitis',
          'Arthritis',
          'Osteoporosis',
          'Anxiety or depression',
          'Sleep apnoea',
          'Bleeding or clotting disorder',
          'None of these',
        ],
      },
      {
        id: 'otherConditions',
        label: 'Any other ongoing medical conditions',
        type: 'textarea',
        rows: 2,
      },
      {
        id: 'surgeries',
        label: 'Operations or hospital admissions',
        type: 'textarea',
        rows: 3,
        placeholder: 'Appendix removed 2014, knee reconstruction 2019...',
        help: 'Include the year if you can remember it.',
      },
      {
        id: 'familyHistory',
        label: 'Does anyone in your immediate family have a significant illness?',
        type: 'checkboxGroup',
        options: [
          'Heart disease before 60',
          'Stroke',
          'Diabetes',
          'Cancer',
          'High blood pressure',
          'Mental illness',
          'Inherited or genetic condition',
          'Not known',
          'None of these',
        ],
        help: 'Parents, brothers, sisters and children.',
      },
      {
        id: 'familyHistoryDetail',
        label: 'Further detail on family history',
        type: 'textarea',
        rows: 2,
      },
      {
        id: 'pregnant',
        label: 'Are you currently pregnant or breastfeeding?',
        type: 'radio',
        options: ['No', 'Pregnant', 'Breastfeeding', 'Both', 'Not sure'],
        showIf: female,
      },
      {
        id: 'cervicalScreening',
        label: 'Approximate date of your last cervical screening test',
        type: 'text',
        placeholder: 'MM/YYYY, or never',
        showIf: female,
        width: 'half',
      },
      {
        id: 'mammogram',
        label: 'Approximate date of your last mammogram',
        type: 'text',
        placeholder: 'MM/YYYY, or never',
        showIf: female,
        width: 'half',
      },
    ],
  },

  /* 7 ------------------------------------------------------------------ */
  {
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
        width: 'third',
      },
      {
        id: 'lastFluVaccine',
        label: 'Year of your last flu vaccine',
        type: 'text',
        inputMode: 'numeric',
        maxLength: 4,
        width: 'third',
      },
    ],
  },

  /* 8 ------------------------------------------------------------------ */
  {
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
        showIf: (a) => {
          const v = str(a, 'alcohol');
          return v !== '' && v !== 'Never';
        },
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
      { id: 'heightCm', label: 'Height (cm)', type: 'number', inputMode: 'numeric', width: 'third' },
      { id: 'weightKg', label: 'Weight (kg)', type: 'number', inputMode: 'decimal', width: 'third' },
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
  },

  /* 9 ------------------------------------------------------------------ */
  {
    id: 'consent',
    title: 'Privacy and consent',
    intro: 'Please read each statement and tick to confirm.',
    fields: [
      {
        id: 'privacyStatement',
        label: 'Collection statement',
        type: 'statement',
        body:
          practice.name +
          ' collects your personal and health information to provide you with medical care, to claim ' +
          'from Medicare or your health fund, and to meet our legal obligations. We handle it under the ' +
          'Privacy Act 1988 and the Australian Privacy Principles. Your record is kept securely and is ' +
          'only accessed by staff involved in your care. We will not disclose it to anyone else without ' +
          'your consent, unless the law requires or permits it. You may ask to see or correct your ' +
          'record, or ask how to make a privacy complaint, by speaking to the ' +
          practice.privacyContact +
          '.',
      },
      {
        id: 'consentPrivacy',
        label: 'I have read and understood the collection statement above.',
        type: 'checkbox',
        required: true,
      },
      {
        id: 'consentTreatment',
        label: 'I consent to being examined and treated by the doctors and nurses at this practice.',
        type: 'checkbox',
        required: true,
      },
      {
        id: 'consentShare',
        label:
          'I consent to my health information being shared with other providers involved in my care, ' +
          'such as specialists, pathology, radiology, hospitals and my pharmacy.',
        type: 'checkbox',
        required: true,
      },
      {
        id: 'consentMyHealthRecord',
        label: 'I consent to this practice uploading to and viewing my My Health Record.',
        type: 'radio',
        options: ['Yes', 'No', 'I do not have a My Health Record'],
        help: 'You can change this at any time, and you can ask us not to upload a specific document.',
      },
      {
        id: 'consentElectronic',
        label:
          'I consent to receiving reminders, results notifications and health information by SMS and ' +
          'email, and I understand these are not fully secure.',
        type: 'checkbox',
      },
      {
        id: 'consentImages',
        label:
          'I consent to clinical photographs being taken where they are needed for my care, and stored ' +
          'in my medical record.',
        type: 'checkbox',
        help: 'Optional. Your doctor will always ask before taking any photograph.',
      },
      {
        id: 'billingStatement',
        label: 'Fees and cancellations',
        type: 'statement',
        body:
          'Our fee schedule is displayed at reception. Accounts are settled on the day of your ' +
          'consultation. If a visit is not bulk billed you will pay the full fee and we will lodge the ' +
          'Medicare rebate for you. Please give us at least 2 hours notice if you cannot attend, so we ' +
          'can offer the appointment to someone else. A fee may be charged for appointments missed ' +
          'without notice.',
      },
      {
        id: 'consentBilling',
        label: 'I have read and accept the fees and cancellation policy.',
        type: 'checkbox',
        required: true,
      },
      {
        id: 'consentResults',
        label: 'How would you like to hear about results that need follow up?',
        type: 'radio',
        options: [
          'Phone me to book a follow up appointment',
          'SMS me to book a follow up appointment',
          'I will phone the practice myself',
        ],
        help: 'The practice does not give results out over the phone without an appointment.',
      },
    ],
  },

  /* 10 ----------------------------------------------------------------- */
  {
    id: 'declaration',
    title: 'Sign and finish',
    intro: 'Sign in the box with your finger or a stylus.',
    fields: [
      {
        id: 'declarationStatement',
        label: 'Declaration',
        type: 'statement',
        body:
          'I declare that the information I have given on this form is true and complete to the best of ' +
          'my knowledge. I will tell the practice if my contact details, Medicare details, medications ' +
          'or medical history change.',
      },
      { id: 'signature', label: 'Signature', type: 'signature', required: true },
      {
        id: 'signedName',
        label: 'Name of the person signing',
        type: 'text',
        required: true,
        width: 'half',
      },
      {
        id: 'signedCapacity',
        label: 'Signing as',
        type: 'radio',
        options: ['The patient', 'Parent or guardian', 'Carer or authorised representative'],
        required: true,
        width: 'half',
      },
    ],
  },
];

/** Sections that apply to the current answers. */
export const visibleSections = (a: Answers): SectionDef[] =>
  sections.filter((s) => (s.showIf ? s.showIf(a) : true));

/** Fields within a section that apply to the current answers. */
export const visibleFields = (s: SectionDef, a: Answers) =>
  s.fields.filter((f) => (f.showIf ? f.showIf(a) : true));

/** Filename-safe patient name, used when the PDF is downloaded. */
export const patientLabel = (a: Answers): string => {
  const name = [str(a, 'familyName'), str(a, 'givenNames')].filter(Boolean).join('-');
  return name.replace(/[^A-Za-z0-9-]+/g, '') || 'patient';
};
