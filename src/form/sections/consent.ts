import type { SectionDef } from './deps';
import { practice } from '../../config';

/**
 * Screen 9: privacy and billing consent.
 *
 * The wording below is a starting point. Check it against the practice's own
 * privacy policy and fee schedule before using it with real patients.
 */
export const consent: SectionDef = {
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
};
