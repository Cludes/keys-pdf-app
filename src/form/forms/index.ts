/**
 * The forms this kiosk offers, assembled from section modules.
 *
 * A form is just an ordered list of modules, so modules are shared rather than
 * copied: `identity` and `signOff` appear in four forms each, and editing one
 * of those files changes all of them at once.
 *
 * To change what the kiosk offers:
 *
 *   - add a form        -> add an entry to `forms` below
 *   - remove a form     -> delete or comment out its entry
 *   - reorder the menu  -> move its entry
 *   - change a screen   -> edit that module in `../sections/`
 *
 * Nothing else needs to change. The hero page, the screens, the validation and
 * the PDF are all built from this list.
 */

import type { FormDef } from '../types';

/* Shared building blocks */
import { identity } from '../sections/identity';
import { signOff } from '../sections/signOff';

/* Form-specific bodies */
import { treatment } from '../sections/treatment';
import { procedureConsent } from '../sections/procedureConsent';
import { prescription } from '../sections/prescription';
import { vaccination } from '../sections/vaccination';

/* The long new-patient intake, one module per screen */
import { patient } from '../sections/patient';
import { contact } from '../sections/contact';
import { emergency } from '../sections/emergency';
import { medicare } from '../sections/medicare';
import { previousCare } from '../sections/previousCare';
import { medical } from '../sections/medical';
import { medications } from '../sections/medications';
import { lifestyle } from '../sections/lifestyle';
import { consent } from '../sections/consent';
import { declaration } from '../sections/declaration';

export const forms: FormDef[] = [
  {
    id: 'treatment-record',
    name: 'Treatment record',
    blurb: 'A one page record of what was done today, signed by the patient.',
    minutes: 1,
    sections: [identity, treatment, signOff],
  },
  {
    id: 'procedure-consent',
    name: 'Procedure consent',
    blurb: 'Consent for a specific procedure, with the pre-procedure safety questions.',
    minutes: 3,
    sections: [identity, procedureConsent, signOff],
  },
  {
    id: 'vaccination-consent',
    name: 'Vaccination consent',
    blurb: 'Pre-vaccination screening, consent, and the 15 minute wait agreement.',
    minutes: 3,
    sections: [identity, vaccination, signOff],
  },
  {
    id: 'prescription-request',
    name: 'Repeat prescription',
    blurb: 'Request repeats without an appointment, with the change and fee questions.',
    minutes: 2,
    sections: [identity, prescription, signOff],
  },
  {
    id: 'new-patient',
    name: 'New patient registration',
    blurb: 'The full intake: history, medications, Medicare, privacy and consent.',
    minutes: 8,
    sections: [
      patient,
      contact,
      emergency,
      medicare,
      previousCare,
      medical,
      medications,
      lifestyle,
      consent,
      declaration,
    ],
  },
];

export const formById = (id: string): FormDef | undefined => forms.find((f) => f.id === id);
