import type { SectionDef } from './deps';

/**
 * Shared building block: the declaration and signature that closes a form.
 *
 * The wording is deliberately generic so it suits every short form. If one
 * form needs its own declaration, give it a module of its own instead of
 * adding conditions here.
 */
export const signOff: SectionDef = {
  id: 'sign-off',
  title: 'Sign and finish',
  intro: 'Sign in the box with your finger or a stylus.',
  fields: [
    {
      id: 'declarationStatement',
      label: 'Declaration',
      type: 'statement',
      body:
        'I confirm that the information I have given on this form is true and complete to the best ' +
        'of my knowledge, and that anything recorded above was explained to me and I had the ' +
        'chance to ask questions.',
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
