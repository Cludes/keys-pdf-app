import type { Answers } from '../form/types';
import { kiosk } from '../config';

const KEY = 'intake-draft-v1';

export interface Draft {
  /** Which form the answers belong to; a draft is useless without it. */
  formId: string;
  answers: Answers;
  step: number;
}

/**
 * Drafts live in sessionStorage, not localStorage: the answers are health
 * information, so they must not outlive the browser session on a shared
 * tablet. Also cleared on submit and on idle timeout.
 */
export function loadDraft(): Draft | null {
  if (!kiosk.keepDraft) return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    if (!parsed || typeof parsed !== 'object' || !parsed.answers || !parsed.formId) return null;
    return {
      formId: parsed.formId,
      answers: parsed.answers,
      step: typeof parsed.step === 'number' ? parsed.step : 0,
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): void {
  if (!kiosk.keepDraft) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Private browsing or storage disabled. The form still works in memory.
  }
}

export function clearDraft(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to do.
  }
}
