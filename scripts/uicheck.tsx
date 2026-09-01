// Headless UI smoke test: run with `npm run check:ui`.
//
// Mounts the real App in a DOM and drives it the way a patient would - start,
// fill each screen, advance, and land on the review page. It exercises the
// navigation, per-section validation and conditional-field rendering that the
// PDF check cannot see.

import { Window } from 'happy-dom';

const window = new Window({ url: 'http://localhost/' });

// Expose the DOM before React is imported, so it binds to these globals.
const g = globalThis as unknown as Record<string, unknown>;
for (const key of [
  'window',
  'document',
  'navigator',
  'location',
  'history',
  'HTMLElement',
  'Element',
  'Node',
  'Event',
  'CustomEvent',
  'MouseEvent',
  'PointerEvent',
  'KeyboardEvent',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'sessionStorage',
  'localStorage',
]) {
  const value = (window as unknown as Record<string, unknown>)[key];
  if (value === undefined) continue;
  // Some of these (navigator) are getter-only globals in node, so define
  // rather than assign.
  Object.defineProperty(g, key, { value, writable: true, configurable: true });
}
Object.defineProperty(g, 'window', { value: window, writable: true, configurable: true });
g['IS_REACT_ACT_ENVIRONMENT'] = true;

const { createRoot } = await import('react-dom/client');
const { act } = await import('react');
const { default: App } = await import('../src/App');
const { sections } = await import('../src/form/schema');

const doc = window.document as unknown as Document;
const container = doc.createElement('div');
doc.body.appendChild(container);

let problems = 0;
const fail = (message: string) => {
  problems++;
  console.log('  FAIL: ' + message);
};

const root = createRoot(container as unknown as HTMLElement);
await act(async () => {
  root.render(<App />);
});

const text = () => container.textContent ?? '';
const buttons = () => Array.from(container.querySelectorAll('button')) as HTMLButtonElement[];
const buttonWith = (label: string) =>
  buttons().find((b) => (b.textContent ?? '').trim().toLowerCase().includes(label.toLowerCase()));

async function click(label: string) {
  const button = buttonWith(label);
  if (!button) {
    fail('no button matching "' + label + '" (screen shows: ' + text().slice(0, 120) + ')');
    return false;
  }
  await act(async () => {
    button.click();
  });
  return true;
}

/* 1. Welcome screen ------------------------------------------------------ */

if (!text().includes('New Patient Registration')) fail('welcome screen did not render');
await click('Start');
if (!text().includes(sections[0].title)) fail('did not reach the first section');

/* 2. Refusing to advance on an empty required section -------------------- */

await click('Next');
if (!text().includes('Please check the highlighted questions')) {
  fail('an empty section was allowed through validation');
}

/* 3. Fill every screen and walk to the review --------------------------- */

/** Set a controlled input the way React's synthetic events expect. */
function setValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const proto = Object.getPrototypeOf(el);
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new window.Event('input', { bubbles: true }) as unknown as Event);
  el.dispatchEvent(new window.Event('change', { bubbles: true }) as unknown as Event);
}

async function fillVisibleFields() {
  const fields = Array.from(container.querySelectorAll('[data-field]')) as HTMLElement[];
  for (const wrapper of fields) {
    const id = wrapper.getAttribute('data-field') ?? '';

    const select = wrapper.querySelector('select') as HTMLSelectElement | null;
    if (select) {
      const option = Array.from(select.options).find((o) => o.value !== '');
      if (option) await act(async () => setValue(select, option.value));
      continue;
    }

    const radios = Array.from(
      wrapper.querySelectorAll('input[type="radio"]'),
    ) as HTMLInputElement[];
    if (radios.length > 0) {
      await act(async () => {
        radios[0].click();
      });
      continue;
    }

    const checkboxes = Array.from(
      wrapper.querySelectorAll('input[type="checkbox"]'),
    ) as HTMLInputElement[];
    if (checkboxes.length > 0) {
      await act(async () => {
        checkboxes[0].click();
      });
      continue;
    }

    const textarea = wrapper.querySelector('textarea') as HTMLTextAreaElement | null;
    if (textarea) {
      await act(async () => setValue(textarea, 'Test answer for ' + id));
      continue;
    }

    const input = wrapper.querySelector('input') as HTMLInputElement | null;
    if (input) {
      const value =
        input.type === 'date'
          ? '1990-04-12'
          : id === 'addressPostcode'
            ? '3754'
            : id === 'medicareNumber'
              ? '1234 56789 0'
              : id === 'medicareIrn'
                ? '1'
                : input.inputMode === 'tel'
                  ? '0412 345 678'
                  : input.type === 'email'
                    ? 'test@example.com'
                    : 'Test ' + id;
      await act(async () => setValue(input, value));
    }
  }
}

const currentTitle = () =>
  (container.querySelector('.topbar-title')?.textContent ?? '').trim();

const visited: string[] = [];
let reachedSignature = false;

for (let guard = 0; guard < 60; guard++) {
  const title = currentTitle();
  if (visited[visited.length - 1] !== title) visited.push(title);

  // Answering a question can reveal another (interpreter language, allergy
  // detail), so fill, and let a rejected Next round-trip and fill the rest.
  await fillVisibleFields();

  if (container.querySelector('.sigpad-canvas')) {
    // The signature needs a real canvas, which happy-dom does not provide, so
    // this is as far as a headless run can drive the form.
    if (!buttonWith('Clear signature')) fail('signature pad rendered without its clear control');
    reachedSignature = true;
    break;
  }

  const before = text();
  await click('Next');
  if (text() === before) {
    fail('stuck on "' + title + '" - Next changed nothing');
    break;
  }
}

console.log('screens visited:', visited.length, 'of', sections.length);
console.log('  ' + visited.join(' > '));

if (!reachedSignature) fail('never reached the signature screen');

const expected = sections.map((s) => s.title);
if (visited.join('|') !== expected.join('|')) {
  fail('screen order was ' + visited.join(' > ') + ', expected ' + expected.join(' > '));
}

/* 4. Conditional rendering in the live tree ------------------------------ */

if (!text().includes('Declaration')) fail('the declaration statement did not render');

console.log(problems === 0 ? 'RESULT: PASS' : 'RESULT: FAIL (' + problems + ' problems)');
await window.happyDOM.close();
process.exit(problems === 0 ? 0 : 1);
