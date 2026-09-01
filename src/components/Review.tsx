import type { Answers, FormDef } from '../form/types';
import { list, otherId, str } from '../form/types';
import { visibleFields, visibleSections } from '../form/schema';

interface Props {
  form: FormDef;
  answers: Answers;
  onEdit: (sectionIndex: number) => void;
}

function display(answers: Answers, id: string, type: string, otherOption?: string): string {
  const v = answers[id];
  if (type === 'checkbox') return v === true ? 'Yes, agreed' : 'Not ticked';
  if (type === 'checkboxGroup') {
    const chosen = list(answers, id);
    if (!chosen.length) return '';
    const other = str(answers, otherId(id));
    return chosen.join(', ') + (other ? ' (' + other + ')' : '');
  }
  if (type === 'date' || type === 'dateParts') {
    const raw = str(answers, id);
    if (!raw) return '';
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString('en-AU');
  }
  const value = str(answers, id);
  const other = str(answers, otherId(id));
  if (other && otherOption && value === otherOption) return otherOption + ': ' + other;
  return value;
}

export function Review({ form, answers, onEdit }: Props) {
  return (
    <div className="review">
      <p className="review-intro">
        Please check your answers. Tap <strong>Change</strong> beside any section you need to fix,
        then submit the form.
      </p>

      {visibleSections(form, answers).map((section, index) => (
        <section className="review-section" key={section.id}>
          <header>
            <h2>{section.title}</h2>
            <button type="button" className="btn btn-quiet" onClick={() => onEdit(index)}>
              Change
            </button>
          </header>
          <dl>
            {visibleFields(section, answers)
              .filter((f) => f.type !== 'statement')
              .map((f) => {
                if (f.type === 'signature') {
                  const sig = str(answers, f.id);
                  return (
                    <div className="review-row" key={f.id}>
                      <dt>{f.label}</dt>
                      <dd>
                        {sig ? (
                          <img className="review-sig" src={sig} alt="Signature" />
                        ) : (
                          <span className="muted">Not signed</span>
                        )}
                      </dd>
                    </div>
                  );
                }
                const value = display(answers, f.id, f.type, f.otherOption);
                return (
                  <div className="review-row" key={f.id}>
                    <dt>{f.pdfLabel ?? f.label}</dt>
                    <dd>{value || <span className="muted">Not answered</span>}</dd>
                  </div>
                );
              })}
          </dl>
        </section>
      ))}
    </div>
  );
}
