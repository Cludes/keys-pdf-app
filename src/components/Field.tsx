import type { AnswerValue, Answers, FieldDef } from '../form/types';
import { list, otherId, str } from '../form/types';
import { SignaturePad } from './SignaturePad';

interface Props {
  field: FieldDef;
  answers: Answers;
  error?: string;
  onChange: (id: string, value: AnswerValue) => void;
}

export function Field({ field: f, answers, error, onChange }: Props) {
  const value = answers[f.id];
  const describedBy = [f.help ? f.id + '-help' : null, error ? f.id + '-error' : null]
    .filter(Boolean)
    .join(' ');

  if (f.type === 'statement') {
    return (
      <div className="field field-full statement">
        <h3>{f.label}</h3>
        <p>{f.body}</p>
      </div>
    );
  }

  const showOther = f.otherOption
    ? Array.isArray(value)
      ? value.includes(f.otherOption)
      : value === f.otherOption
    : false;

  return (
    <div
      className={'field field-' + (f.width ?? 'full') + (error ? ' has-error' : '')}
      data-field={f.id}
    >
      <label className="field-label" htmlFor={f.id}>
        {f.label}
        {f.required && (
          <span className="req" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {f.help && (
        <p className="field-help" id={f.id + '-help'}>
          {f.help}
        </p>
      )}

      {renderControl()}

      {showOther && (
        <input
          className="input other-input"
          type="text"
          placeholder="Please tell us more"
          value={str(answers, otherId(f.id))}
          onChange={(e) => onChange(otherId(f.id), e.target.value)}
        />
      )}

      {error && (
        <p className="field-error" id={f.id + '-error'} role="alert">
          {error}
        </p>
      )}
    </div>
  );

  function renderControl() {
    switch (f.type) {
      case 'textarea':
        return (
          <textarea
            id={f.id}
            className="input"
            rows={f.rows ?? 3}
            placeholder={f.placeholder}
            maxLength={f.maxLength}
            value={str(answers, f.id)}
            aria-describedby={describedBy || undefined}
            aria-invalid={Boolean(error)}
            onChange={(e) => onChange(f.id, e.target.value)}
          />
        );

      case 'select':
        return (
          <select
            id={f.id}
            className="input"
            value={str(answers, f.id)}
            aria-describedby={describedBy || undefined}
            aria-invalid={Boolean(error)}
            onChange={(e) => onChange(f.id, e.target.value)}
          >
            <option value="">Please choose</option>
            {f.options?.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="choices" role="radiogroup" aria-labelledby={f.id}>
            {f.options?.map((o) => {
              const checked = str(answers, f.id) === o;
              return (
                <label key={o} className={'choice' + (checked ? ' selected' : '')}>
                  <input
                    type="radio"
                    name={f.id}
                    value={o}
                    checked={checked}
                    onChange={() => onChange(f.id, o)}
                  />
                  <span>{o}</span>
                </label>
              );
            })}
          </div>
        );

      case 'checkboxGroup':
        return (
          <div className="choices">
            {f.options?.map((o) => {
              const chosen = list(answers, f.id);
              const checked = chosen.includes(o);
              return (
                <label key={o} className={'choice' + (checked ? ' selected' : '')}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      // "None of these" is exclusive, in both directions.
                      const isNone = o.startsWith('None') || o === 'Not known';
                      if (checked) {
                        onChange(
                          f.id,
                          chosen.filter((c) => c !== o),
                        );
                      } else if (isNone) {
                        onChange(f.id, [o]);
                      } else {
                        onChange(
                          f.id,
                          [...chosen.filter((c) => !c.startsWith('None') && c !== 'Not known'), o],
                        );
                      }
                    }}
                  />
                  <span>{o}</span>
                </label>
              );
            })}
          </div>
        );

      case 'checkbox':
        return (
          <label className={'consent' + (value === true ? ' selected' : '')}>
            <input
              type="checkbox"
              checked={value === true}
              onChange={(e) => onChange(f.id, e.target.checked)}
            />
            <span>I agree</span>
          </label>
        );

      case 'signature':
        return (
          <SignaturePad value={str(answers, f.id)} onChange={(dataUrl) => onChange(f.id, dataUrl)} />
        );

      default:
        return (
          <input
            id={f.id}
            className="input"
            type={f.type === 'number' ? 'text' : f.type}
            inputMode={f.inputMode}
            placeholder={f.placeholder}
            maxLength={f.maxLength}
            autoComplete="off"
            value={str(answers, f.id)}
            aria-describedby={describedBy || undefined}
            aria-invalid={Boolean(error)}
            onChange={(e) => onChange(f.id, e.target.value)}
          />
        );
    }
  }
}
