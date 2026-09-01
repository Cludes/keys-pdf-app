import type { SectionDef } from './deps';

/**
 * Screen 10: the declaration and signature.
 *
 * This module should stay last - the app treats the signature as the final
 * step before the review screen.
 */
export const declaration: SectionDef = {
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
};
