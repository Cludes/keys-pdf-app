import type { AnswerValue, Answers, FieldDef } from '../form/types';
import { list, otherId, str } from '../form/types';
import { SignaturePad } from './SignaturePad';
import { DateParts } from './DateParts';

interface Props {
  field: FieldDef;
  answers: Answers;
  error?: string;
  onChange: (id: string, value: AnswerValue) => void;
}

/** Choices that cancel every other choice in the same group. */
const isExclusive = (option: string) => option.startsWith('None') || option === 'Not known';

export function Field({ field: f, answers, error, onChange }: Props) {
  const value = answers[f.id];
  const helpId = f.id + '-help';
  const errorId = f.id + '-error';
  const describedBy =
    [f.help ? helpId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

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

  /* Radio and checkbox groups are a set of controls answering one question, so
     they need a fieldset and legend rather than a label pointing at a single
     input. Everything else keeps a plain label. */
  const grouped = f.type === 'radio' || f.type === 'checkboxGroup' || f.type === 'dateParts';

  const labelBlock = (
    <>
      {f.label}
      {f.required && <span className="req"> *</span>}
    </>
  );

  /* The control sits in its own block pushed to the bottom of the grid row,
     so that a question carrying help text does not knock its neighbour's
     input out of line. */
  const body = (
    <div className="field-control">
      {renderControl()}

      {showOther && (
        <input
          className="input other-input"
          type="text"
          aria-label={'Please tell us more about: ' + f.label}
          placeholder="Please tell us more"
          value={str(answers, otherId(f.id))}
          onChange={(e) => onChange(otherId(f.id), e.target.value)}
        />
      )}

      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );

  const head = f.help ? (
    <p className="field-help" id={helpId}>
      {f.help}
    </p>
  ) : null;

  const className =
    'field field-' +
    (f.width ?? 'full') +
    (grouped && f.type !== 'dateParts' ? ' field-grouped' : '') +
    (error ? ' has-error' : '');

  /* A consent tick reads better as one wide row - box then wording - than as a
     long label with a stranded "I agree" chip under it. */
  if (f.type === 'checkbox') {
    return (
      <div className={className + ' field-consent'} data-field={f.id}>
        <label className={'consent' + (value === true ? ' selected' : '')}>
          <input
            id={f.id}
            type="checkbox"
            checked={value === true}
            aria-describedby={describedBy}
            aria-invalid={Boolean(error)}
            onChange={(e) => onChange(f.id, e.target.checked)}
          />
          <span className="consent-text">{labelBlock}</span>
        </label>
        {head}
        {error && (
          <p className="field-error" id={errorId}>
            {error}
          </p>
        )}
      </div>
    );
  }

  if (grouped) {
    return (
      <fieldset className={className} data-field={f.id}>
        <legend className="field-label">{labelBlock}</legend>
        {head}
        {body}
      </fieldset>
    );
  }

  return (
    <div className={className} data-field={f.id}>
      <label className="field-label" htmlFor={f.id}>
        {labelBlock}
      </label>
      {head}
      {body}
    </div>
  );

  /** Replace a multi-choice answer, honouring the exclusive "None" options. */
  function toggleInGroup(option: string, chosen: string[], checked: boolean): string[] {
    if (checked) return chosen.filter((c) => c !== option);
    if (isExclusive(option)) return [option];
    return [...chosen.filter((c) => !isExclusive(c)), option];
  }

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
            aria-describedby={describedBy}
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
            aria-describedby={describedBy}
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              onChange(f.id, e.target.value);
              // Drop any stale free text if the "other" choice was abandoned.
              if (f.otherOption && e.target.value !== f.otherOption) {
                onChange(otherId(f.id), '');
              }
            }}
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
          <div className="choices">
            {f.options?.map((o) => {
              const checked = str(answers, f.id) === o;
              return (
                <label key={o} className={'choice' + (checked ? ' selected' : '')}>
                  <input
                    type="radio"
                    name={f.id}
                    value={o}
                    checked={checked}
                    aria-describedby={describedBy}
                    onChange={() => {
                      onChange(f.id, o);
                      if (f.otherOption && o !== f.otherOption) onChange(otherId(f.id), '');
                    }}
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
                    aria-describedby={describedBy}
                    onChange={() => {
                      const next = toggleInGroup(o, chosen, checked);
                      onChange(f.id, next);
                      if (f.otherOption && !next.includes(f.otherOption)) {
                        onChange(otherId(f.id), '');
                      }
                    }}
                  />
                  <span>{o}</span>
                </label>
              );
            })}
          </div>
        );

      case 'dateParts':
        return (
          <DateParts
            id={f.id}
            answers={answers}
            invalid={Boolean(error)}
            describedBy={describedBy}
            onChange={onChange}
          />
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
            aria-describedby={describedBy}
            aria-invalid={Boolean(error)}
            onChange={(e) => onChange(f.id, e.target.value)}
          />
        );
    }
  }
}
