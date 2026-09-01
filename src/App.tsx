import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AnswerValue, Answers, FormDef } from './form/types';
import { formById, forms, patientLabel, visibleFields, visibleSections } from './form/schema';
import { errorSummary, validateSection, type Errors } from './lib/validate';
import { clearDraft, loadDraft, saveDraft } from './lib/storage';
import { useIdleReset } from './lib/useIdleReset';
import { Field } from './components/Field';
import { Review } from './components/Review';
import { Hero } from './components/Hero';
import { kiosk } from './config';

type Stage = 'hero' | 'form' | 'review' | 'submitting' | 'done' | 'error';

export default function App() {
  const [stage, setStage] = useState<Stage>('hero');
  const [form, setForm] = useState<FormDef | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  // Set when the patient jumped here from the review screen, so Next takes
  // them straight back rather than through every remaining screen again.
  const [returnToReview, setReturnToReview] = useState(false);
  // The finished PDF, kept so the confirmation screen can re-offer it. Revoked
  // on reset, so it does not outlive the patient's session on a shared tablet.
  const [completed, setCompleted] = useState<{ url: string; filename: string } | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => (form ? visibleSections(form, answers) : []), [form, answers]);
  const section = sections[Math.min(step, Math.max(0, sections.length - 1))];
  const isLastStep = step >= sections.length - 1;

  /* Draft persistence ---------------------------------------------------- */

  const [resume, setResume] = useState<{ form: FormDef; answers: Answers; step: number } | null>(
    null,
  );

  useEffect(() => {
    const draft = loadDraft();
    if (!draft || Object.keys(draft.answers).length === 0) return;
    const saved = formById(draft.formId);
    if (saved) setResume({ form: saved, answers: draft.answers, step: draft.step });
  }, []);

  // Debounced: the answers include a signature image, so writing on every
  // keystroke would serialise a few hundred KB per character typed.
  useEffect(() => {
    if (!form) return;
    if (stage !== 'form' && stage !== 'review') return;
    const t = window.setTimeout(() => saveDraft({ formId: form.id, answers, step }), 400);
    return () => window.clearTimeout(t);
  }, [form, answers, step, stage]);

  // Fetch the PDF library in the background while the patient is still typing,
  // so submitting does not wait on a download.
  useEffect(() => {
    if (stage === 'form') void import('./pdf/generatePdf');
  }, [stage]);

  // Focus moves to the new screen's heading, otherwise it stays on the Next
  // button and a screen reader never announces the new screen.
  useEffect(() => {
    if (stage === 'form' || stage === 'review') headingRef.current?.focus();
  }, [stage, step]);

  /* Reset ---------------------------------------------------------------- */

  const reset = useCallback(() => {
    setCompleted((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    setForm(null);
    setAnswers({});
    setErrors({});
    setStep(0);
    setResume(null);
    setReturnToReview(false);
    setFailure('');
    clearDraft();
    setStage('hero');
  }, []);

  const startForm = useCallback((picked: FormDef) => {
    setForm(picked);
    setAnswers({});
    setErrors({});
    setStep(0);
    setReturnToReview(false);
    setStage('form');
  }, []);

  const idleActive = stage === 'form' || stage === 'review';
  const { secondsLeft, keepAlive } = useIdleReset(idleActive, reset);

  // Return the kiosk to the welcome screen a short while after a submission,
  // so the confirmation (and the patient's name) is not left on display.
  useEffect(() => {
    if (stage !== 'done') return;
    // Longer than the other screens: the patient may still be saving the PDF,
    // and resetting revokes the file behind the download button.
    const t = window.setTimeout(reset, 90000);
    return () => window.clearTimeout(t);
  }, [stage, reset]);

  /* Navigation ----------------------------------------------------------- */

  const setAnswer = useCallback((id: string, value: AnswerValue) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const scrollToTop = () => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const goNext = () => {
    const found = validateSection(section, answers);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      // Move focus to the summary so a screen reader announces what is wrong,
      // and a keyboard user lands on the links to each question.
      window.setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }
    setErrors({});
    if (returnToReview || isLastStep) {
      setReturnToReview(false);
      setStage('review');
    } else {
      setStep((s) => s + 1);
    }
    scrollToTop();
  };

  const goBack = () => {
    setErrors({});
    if (stage === 'review') {
      setStage('form');
      setStep(sections.length - 1);
    } else if (returnToReview) {
      setReturnToReview(false);
      setStage('review');
    } else if (step > 0) {
      setStep((s) => s - 1);
    } else {
      reset();
    }
    scrollToTop();
  };

  /** Jump to one question and put the cursor in it. */
  const focusField = (id: string) => {
    const wrapper = document.querySelector('[data-field="' + id + '"]');
    wrapper?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const control = wrapper?.querySelector(
      'input:not([type="hidden"]), textarea, select, canvas',
    ) as HTMLElement | null;
    control?.focus({ preventScroll: true });
  };

  /* Submission ----------------------------------------------------------- */

  const submit = async () => {
    if (!form) return;
    // Re-check every section, in case a late answer revealed a required field.
    for (let i = 0; i < sections.length; i++) {
      const found = validateSection(sections[i], answers);
      if (Object.keys(found).length > 0) {
        setErrors(found);
        setStep(i);
        setStage('form');
        scrollToTop();
        return;
      }
    }

    setStage('submitting');
    try {
      const { generatePdf } = await import('./pdf/generatePdf');
      const bytes = await generatePdf(form, answers);
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const filename =
        form.id + '-' + patientLabel(answers) + '-' + new Date().toISOString().slice(0, 10) + '.pdf';

      // Send it to the practice, when there is somewhere to send it.
      if (kiosk.submitUrl) {
        const body = new FormData();
        body.append('file', blob, filename);
        body.append('patient', patientLabel(answers));
        body.append('form', form.id);
        const res = await fetch(kiosk.submitUrl, { method: 'POST', body });
        if (!res.ok) throw new Error('The practice system returned ' + res.status);
      }

      // Keep the file around so the confirmation screen can offer it, and save
      // a copy straight away when that is switched on.
      const url = URL.createObjectURL(blob);
      setCompleted((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { url, filename };
      });

      if (kiosk.downloadCopy) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }

      clearDraft();
      setStage('done');
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Unknown error');
      setStage('error');
    }
  };

  /* Screens -------------------------------------------------------------- */

  if (stage === 'hero' || !form) {
    return (
      <div className="screen scrolling">
        <Hero
          forms={forms}
          onPick={startForm}
          resume={
            resume
              ? {
                  form: resume.form,
                  onResume: () => {
                    setForm(resume.form);
                    setAnswers(resume.answers);
                    setStep(resume.step);
                    setResume(null);
                    setStage('form');
                  },
                  onDiscard: reset,
                }
              : undefined
          }
        />
      </div>
    );
  }

  if (stage === 'submitting') {
    return (
      <div className="screen centred">
        <div className="card state-centre">
          <div className="spinner" aria-hidden="true" />
          <h1>Saving your form</h1>
          <p className="lead">This will only take a moment.</p>
        </div>
      </div>
    );
  }

  if (stage === 'done') {
    return (
      <div className="screen centred">
        <div className="card welcome state-centre">
          <div className="tick" aria-hidden="true">
            &#10003;
          </div>
          <h1>Thank you</h1>
          <p className="lead">
            {kiosk.submitUrl
              ? 'Your form has been sent to the practice.'
              : 'Your form is complete.'}
            {kiosk.downloadCopy && ' A PDF copy has been saved to this device.'}
          </p>
          {completed && (
            <a className="btn btn-primary btn-xl" href={completed.url} download={completed.filename}>
              Download the PDF
            </a>
          )}
          <p className="fineprint">
            If nothing downloaded, tap the button above. Please hand the tablet back to reception
            when you are finished.
          </p>
          <button className="btn btn-quiet" onClick={reset}>
            Finish
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="screen centred">
        <div className="card welcome">
          <h1>We could not save the form</h1>
          <p className="lead">
            Nothing has been lost. Please try again, or hand the tablet to reception.
          </p>
          <p className="fineprint">{failure}</p>
          <button className="btn btn-primary btn-xl" onClick={() => setStage('review')}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const reviewing = stage === 'review';
  const summary = reviewing ? [] : errorSummary(section, answers, errors);

  return (
    <div className="screen">
      <header className="topbar">
        <div className="topbar-inner">
          <div>
            <p className="eyebrow">{form.name}</p>
            <h1 className="topbar-title" tabIndex={-1} ref={headingRef}>
              {reviewing ? 'Check your answers' : section.title}
            </h1>
          </div>
          <p className="stepcount">
            {reviewing ? 'Final step' : 'Step ' + (step + 1) + ' of ' + (sections.length + 1)}
          </p>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={sections.length + 1}
          aria-valuenow={reviewing ? sections.length + 1 : step + 1}
          aria-label="Progress through the form"
        >
          {sections.map((s, i) => (
            <div
              key={s.id}
              className={
                'progress-step' +
                (reviewing || i < step ? ' done' : '') +
                (!reviewing && i === step ? ' current' : '')
              }
            />
          ))}
          <div className={'progress-step' + (reviewing ? ' current' : '')} />
        </div>
      </header>

      <main className="content" ref={mainRef}>
        {reviewing ? (
          <Review
            form={form}
            answers={answers}
            onEdit={(index) => {
              setStep(index);
              setReturnToReview(true);
              setStage('form');
              scrollToTop();
            }}
          />
        ) : (
          <>
            {section.intro && <p className="section-intro">{section.intro}</p>}
            {Object.keys(errors).length > 0 && (
              <div
                className="form-error"
                role="alert"
                tabIndex={-1}
                ref={summaryRef}
                aria-labelledby="error-summary-title"
              >
                <p id="error-summary-title" className="form-error-title">
                  Please check {summary.length === 1 ? 'this answer' : 'these answers'}
                </p>
                <ul>
                  {summary.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => focusField(item.id)}>
                        {item.label} - {item.message}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="form-panel">
              <div className="grid">
                {visibleFields(section, answers).map((f) => (
                  <Field
                    key={f.id}
                    field={f}
                    answers={answers}
                    error={errors[f.id]}
                    onChange={setAnswer}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="actions">
        <div className="actions-inner">
        <button className="btn btn-secondary btn-lg" onClick={goBack}>
          Back
        </button>
        {reviewing ? (
          <button className="btn btn-primary btn-lg" onClick={submit}>
            Submit my form
          </button>
        ) : (
          <button className="btn btn-primary btn-lg" onClick={goNext}>
            {returnToReview ? 'Back to my answers' : isLastStep ? 'Review my answers' : 'Next'}
          </button>
        )}
        </div>
      </footer>

      {secondsLeft !== null && (
        <div className="idle" role="alertdialog" aria-live="assertive">
          <div className="card">
            <h2>Are you still there?</h2>
            <p className="lead">
              For your privacy this form will clear in {secondsLeft} second
              {secondsLeft === 1 ? '' : 's'}.
            </p>
            <button className="btn btn-primary btn-lg" onClick={keepAlive}>
              I am still here
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
