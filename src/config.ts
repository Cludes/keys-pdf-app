/**
 * Practice details. Edit this file to rebrand the kiosk and the PDF header -
 * nothing else needs to change.
 */
export const practice = {
  name: 'Your Medical Practice',
  tagline: 'New Patient Registration',
  abn: '00 000 000 000',
  addressLine: '123 Example Street, Suburb VIC 3000',
  phone: '(03) 0000 0000',
  email: 'reception@example.com.au',
  /** Printed at the foot of every PDF page. */
  privacyContact: 'Practice Manager',
};

export const kiosk = {
  /** Clear the form and return to the welcome screen after this many seconds idle. */
  idleTimeoutSeconds: 240,
  /** Seconds of "are you still there?" warning before the wipe. */
  idleWarningSeconds: 30,
  /**
   * Keep a draft in sessionStorage so an accidental reload does not lose the
   * form. Cleared on submit, on idle timeout and when the tab closes.
   * Set to false if the practice would rather nothing touch tablet storage.
   */
  keepDraft: true,
  /**
   * Optional endpoint the finished PDF is POSTed to (multipart/form-data,
   * field name "file"). Set at build time with VITE_SUBMIT_URL.
   */
  submitUrl: import.meta.env.VITE_SUBMIT_URL ?? '',
  /**
   * Download a copy of the PDF to the device on submit. On by default: with no
   * submit endpoint configured this is the only way the form gets anywhere, and
   * even with one it gives the patient their own copy. The confirmation screen
   * also offers a download button, because a browser can silently refuse a
   * download it did not consider user-initiated.
   */
  downloadCopy: true,
};
