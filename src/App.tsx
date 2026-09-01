import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AnswerValue, Answers } from './form/types';
import { patientLabel, visibleFields, visibleSections } from './form/schema';
import { validateSection, type Errors } from './lib/validate';
import { clearDraft, loadDraft, saveDraft } from './lib/storage';
import { useIdleReset } from './lib/useIdleReset';
import { Field } from './components/Field';
import { Review } from './components/Review';
import { kiosk, practice } from './config';

type Stage = 'welcome' | 'form' | 'review' | 'submitting' | 'done' | 'error';

export default function App() {
  const [stage, setStage] = useState<Stage>('welcome');
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const mainRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => visibleSections(answers), [answers]);
  const section = sections[Math.min(step, sections.length - 1)];
  const isLastStep = step >= sections.length - 1;

  /* Draft persistence ---------------------------------------------------- */

  const [resumeStep, setResumeStep] = useState(0);

  useEffect(() => {
    const draft = loadDraft();
    if (draft && Object.keys(draft.answers).length > 0) {
      setAnswers(draft.answers);
      setResumeStep(draft.step);
    }
  }, []);

  useEffect(() => {
    if (stage === 'form' || stage === 'review') saveDraft({ answers, step });
  }, [answers, step, stage]);

  // Fetch the PDF library in the background while the patient is still typing,
  // so submitting does not wait on a download.
  useEffect(() => {
    if (stage === 'form') void import('./pdf/generatePdf');
  }, [stage]);

  /* Reset ---------------------------------------------------------------- */

  const reset = useCallback(() => {
    setAnswers({});
    setErrors({});
    setStep(0);
    setResumeStep(0);
    setFailure('');
    clearDraft();
    setStage('welcome');
  }, []);

  const idleActive = stage === 'form' || stage === 'review';
  const { secondsLeft, keepAlive } = useIdleReset(idleActive, reset);

  // Return the kiosk to the welcome screen a short while after a submission,
  // so the confirmation (and the patient's name) is not left on display.
  useEffect(() => {
    if (stage !== 'done') return;
    const t = window.setTimeout(reset, 25000);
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
      const firstId = visibleFields(section, answers).find((f) => f.id in found)?.id;
      if (firstId) {
        document
          .querySelector('[data-field="' + firstId + '"]')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    setErrors({});
    if (isLastStep) {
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
    } else if (step > 0) {
      setStep((s) => s - 1);
    } else {
      setStage('welcome');
    }
    scrollToTop();
  };

  /* Submission ----------------------------------------------------------- */

  const submit = async () => {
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
      const bytes = await generatePdf(answers);
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const filename =
        'intake-' + patientLabel(answers) + '-' + new Date().toISOString().slice(0, 10) + '.pdf';

      if (kiosk.submitUrl) {
        const body = new FormData();
        body.append('file', blob, filename);
        body.append('patient', patientLabel(answers));
        const res = await fetch(kiosk.submitUrl, { method: 'POST', body });
        if (!res.ok) throw new Error('The practice system returned ' + res.status);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        // Give the browser a moment to start the download before revoking.
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      }

      clearDraft();
      setStage('done');
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Unknown error');
      setStage('error');
    }
  };

  /* Screens -------------------------------------------------------------- */

  if (stage === 'welcome') {
    const hasDraft = Object.keys(answers).length > 0;
    return (
      <div className="screen centred">
        <div className="card welcome">
          <p className="eyebrow">{practice.name}</p>
          <h1>{practice.tagline}</h1>
          <p className="lead">
            This form takes about 5 minutes. Your answers go straight into your medical record and
            are treated as confidential.
          </p>
          <p className="lead small">
            Have your Medicare card and any concession cards handy. You can go back and change your
            answers before you submit.
          </p>
          <button
            className="btn btn-primary btn-xl"
            onClick={() => {
              setStep(hasDraft ? resumeStep : 0);
              setStage('form');
            }}
          >
            {hasDraft ? 'Continue where I left off' : 'Start'}
          </button>
          {hasDraft && (
            <button className="btn btn-quiet" onClick={reset}>
              Start again
            </button>
          )}
          <p className="fineprint">
            Please hand the tablet back to reception when you have finished.
          </p>
        </div>
      </div>
    );
  }

  if (stage === 'submitting') {
    return (
      <div className="screen centred">
        <div className="card">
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
        <div className="card welcome">
          <div className="tick" aria-hidden="true">
            &#10003;
          </div>
          <h1>Thank you</h1>
          <p className="lead">
            Your registration has been submitted. Please hand the tablet back to reception.
          </p>
          <button className="btn btn-primary btn-xl" onClick={reset}>
            Done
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
  const progress = reviewing ? 100 : ((step + 1) / (sections.length + 1)) * 100;

  return (
    <div className="screen">
      <header className="topbar">
        <div className="topbar-inner">
          <div>
            <p className="eyebrow">{practice.name}</p>
            <h1 className="topbar-title">{reviewing ? 'Check your answers' : section.title}</h1>
          </div>
          <p className="stepcount">
            {reviewing ? 'Final step' : 'Step ' + (step + 1) + ' of ' + (sections.length + 1)}
          </p>
        </div>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)}>
          <div className="progress-bar" style={{ width: progress + '%' }} />
        </div>
      </header>

      <main className="content" ref={mainRef}>
        {reviewing ? (
          <Review
            answers={answers}
            onEdit={(index) => {
              setStep(index);
              setStage('form');
              scrollToTop();
            }}
          />
        ) : (
          <>
            {section.intro && <p className="section-intro">{section.intro}</p>}
            {Object.keys(errors).length > 0 && (
              <p className="form-error" role="alert">
                Please check the highlighted questions below.
              </p>
            )}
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
          </>
        )}
      </main>

      <footer className="actions">
        <button className="btn btn-secondary btn-lg" onClick={goBack}>
          Back
        </button>
        {reviewing ? (
          <button className="btn btn-primary btn-lg" onClick={submit}>
            Submit my form
          </button>
        ) : (
          <button className="btn btn-primary btn-lg" onClick={goNext}>
            {isLastStep ? 'Review my answers' : 'Next'}
          </button>
        )}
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
