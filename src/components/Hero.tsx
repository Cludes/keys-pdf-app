import type { FormDef } from '../form/types';
import { practice } from '../config';

interface Props {
  forms: FormDef[];
  onPick: (form: FormDef) => void;
  /** Shown when a part-finished form is still in the session. */
  resume?: { form: FormDef; onResume: () => void; onDiscard: () => void };
}

/** The kiosk's front screen: pick a form. */
export function Hero({ forms, onPick, resume }: Props) {
  return (
    <div className="hero">
      <header className="hero-head">
        <p className="eyebrow">{practice.name}</p>
        <h1>Welcome</h1>
        <p className="hero-lead">
          Choose the form you have been asked to fill in. Your answers stay on this tablet and go
          straight to the practice.
        </p>
      </header>

      {resume && (
        <div className="hero-resume">
          <div>
            <p className="hero-resume-title">You have an unfinished {resume.form.name}</p>
            <p className="hero-resume-note">Pick up where you left off, or start again.</p>
          </div>
          <div className="hero-resume-actions">
            <button className="btn btn-secondary" onClick={resume.onDiscard}>
              Discard
            </button>
            <button className="btn btn-primary" onClick={resume.onResume}>
              Continue
            </button>
          </div>
        </div>
      )}

      <ul className="hero-grid">
        {forms.map((form, i) => (
          <li key={form.id}>
            <button className="form-card" onClick={() => onPick(form)}>
              <span className="form-card-index">{String(i + 1).padStart(2, '0')}</span>
              <span className="form-card-body">
                <span className="form-card-name">{form.name}</span>
                <span className="form-card-blurb">{form.blurb}</span>
                <span className="form-card-meta">
                  {form.sections.length} {form.sections.length === 1 ? 'screen' : 'screens'} &middot;
                  about {form.minutes} {form.minutes === 1 ? 'minute' : 'minutes'}
                </span>
              </span>
              <span className="form-card-go" aria-hidden="true">
                &rarr;
              </span>
            </button>
          </li>
        ))}
      </ul>

      <footer className="hero-foot">
        <p>
          {practice.addressLine} &middot; {practice.phone}
        </p>
        <p>Please hand the tablet back to reception when you have finished.</p>
      </footer>
    </div>
  );
}
