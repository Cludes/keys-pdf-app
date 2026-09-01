import { useEffect, useRef } from 'react';
import type { Answers, AnswerValue } from '../form/types';
import { isoFromParts, partId, str } from '../form/types';

interface Props {
  id: string;
  answers: Answers;
  invalid: boolean;
  describedBy?: string;
  onChange: (id: string, value: AnswerValue) => void;
}

const BOXES = [
  { part: 'day' as const, label: 'Day', placeholder: 'DD', size: 2 },
  { part: 'month' as const, label: 'Month', placeholder: 'MM', size: 2 },
  { part: 'year' as const, label: 'Year', placeholder: 'YYYY', size: 4 },
];

/**
 * Three-box date entry, used for the date of birth.
 *
 * A native date picker opens on today and makes a patient scroll back decades,
 * which is slow and error-prone for the people most likely to be filling this
 * in. Typing 04 09 1978 is faster and needs no fine motor control.
 *
 * The boxes are what the patient edits; the combined ISO date is derived from
 * them and written to the field's own id, so everything downstream - the
 * validator, the review screen, the PDF - sees an ordinary date.
 */
export function DateParts({ id, answers, invalid, describedBy, onChange }: Props) {
  const refs = useRef<Record<string, HTMLInputElement | null>>({});
  const hydrated = useRef(false);

  const day = str(answers, partId(id, 'day'));
  const month = str(answers, partId(id, 'month'));
  const year = str(answers, partId(id, 'year'));
  const stored = str(answers, id);

  // A resumed draft carries the ISO date but not the boxes, so fill them in
  // once rather than letting the empty boxes wipe the stored date.
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    if (stored && !day && !month && !year) {
      const [y, m, d] = stored.split('-');
      if (y && m && d) {
        onChange(partId(id, 'day'), d);
        onChange(partId(id, 'month'), m);
        onChange(partId(id, 'year'), y);
      }
    }
  }, [id, stored, day, month, year, onChange]);

  /* Derive the combined date from whatever is in the boxes right now.
     Deriving on render rather than inside the change handler keeps it correct
     when the boxes are filled faster than React re-renders. */
  const iso = isoFromParts(day, month, year);
  useEffect(() => {
    if (!hydrated.current) return;
    if (stored !== iso) onChange(id, iso);
  }, [id, iso, stored, onChange]);

  const setPart = (part: 'day' | 'month' | 'year', raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, part === 'year' ? 4 : 2);
    onChange(partId(id, part), digits);

    // Jump to the next box once this one is full, so the whole date can be
    // typed without looking up.
    if (part !== 'year' && digits.length === 2) {
      refs.current[part === 'day' ? 'month' : 'year']?.focus();
    }
  };

  return (
    <div className="dateparts">
      {BOXES.map(({ part, label, placeholder, size }) => (
        <div className="datepart" key={part}>
          <label className="datepart-label" htmlFor={partId(id, part)}>
            {label}
          </label>
          <input
            id={partId(id, part)}
            ref={(el) => {
              refs.current[part] = el;
            }}
            className={'input datepart-input datepart-' + part}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder={placeholder}
            maxLength={size}
            value={str(answers, partId(id, part))}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            onChange={(e) => setPart(part, e.target.value)}
          />
        </div>
      ))}
    </div>
  );
}
