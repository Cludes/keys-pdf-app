// Headless UI smoke test: run with `npm run check:ui`.
//
// Mounts the real App in a DOM and drives it the way a patient would: pick a
// form on the hero page, fill each screen, advance. It covers the navigation,
// per-section validation and conditional rendering that the PDF check cannot
// see, and it does this for every form in the registry.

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
const { forms } = await import('../src/form/schema');

const doc = window.document as unknown as Document;

let problems = 0;
const fail = (message: string) => {
  problems++;
  console.log('    FAIL: ' + message);
};

/* Helpers ---------------------------------------------------------------- */

/** Set a controlled input the way React's synthetic events expect. */
function setValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new window.Event('input', { bubbles: true }) as unknown as Event);
  el.dispatchEvent(new window.Event('change', { bubbles: true }) as unknown as Event);
}

const SPECIFIC: Record<string, string> = {
  addressPostcode: '3754',
  medicareNumber: '2123 45670 1',
  medicareIrn: '2',
  lastTetanus: '2019',
  lastFluVaccine: '2024',
  medicareExpiry: '08/2029',
};

/* Drive one form from the hero page to its signature screen ---------------- */

async function runForm(formName: string, expectedScreens: string[]) {
  const container = doc.createElement('div');
  doc.body.appendChild(container);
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
      fail('no button matching "' + label + '" (screen: ' + text().slice(0, 100) + ')');
      return false;
    }
    await act(async () => {
      button.click();
    });
    return true;
  }

  async function fillVisibleFields() {
    for (const wrapper of Array.from(container.querySelectorAll('[data-field]')) as HTMLElement[]) {
      const id = wrapper.getAttribute('data-field') ?? '';

      const select = wrapper.querySelector('select') as HTMLSelectElement | null;
      if (select) {
        const option = Array.from(select.options).find((o) => o.value !== '');
        if (option) await act(async () => setValue(select, option.value));
        continue;
      }

      const radios = Array.from(wrapper.querySelectorAll('input[type="radio"]')) as HTMLInputElement[];
      if (radios.length > 0) {
        await act(async () => radios[0].click());
        continue;
      }

      const checkboxes = Array.from(
        wrapper.querySelectorAll('input[type="checkbox"]'),
      ) as HTMLInputElement[];
      if (checkboxes.length > 0) {
        await act(async () => checkboxes[0].click());
        continue;
      }

      const textarea = wrapper.querySelector('textarea') as HTMLTextAreaElement | null;
      if (textarea) {
        await act(async () => setValue(textarea, 'Test answer for ' + id));
        continue;
      }

      // A dateParts question is three boxes, so fill all of them.
      const dateBoxes = Array.from(wrapper.querySelectorAll('.datepart-input')) as HTMLInputElement[];
      if (dateBoxes.length === 3) {
        await act(async () => setValue(dateBoxes[0], '19'));
        await act(async () => setValue(dateBoxes[1], '06'));
        await act(async () => setValue(dateBoxes[2], '1978'));
        continue;
      }

      const input = wrapper.querySelector('input') as HTMLInputElement | null;
      if (input) {
        const value =
          SPECIFIC[id] ??
          (input.inputMode === 'tel'
            ? '0412 345 678'
            : input.type === 'email'
              ? 'test@example.com'
              : 'Test ' + id);
        await act(async () => setValue(input, value));
      }
    }
  }

  /* Hero page */
  if (!text().includes('Welcome')) fail('the hero page did not render');
  const cards = container.querySelectorAll('.form-card');
  if (cards.length !== forms.length) {
    fail('hero showed ' + cards.length + ' cards, expected ' + forms.length);
  }
  if (!(await click(formName))) return;

  /* Empty first screen must be refused, and must say which questions */
  await click('Next');
  if (!text().includes('Please check')) fail('an empty section was allowed through');
  if (container.querySelectorAll('.form-error button').length === 0) {
    fail('the error summary listed no questions');
  }

  /* Walk the form */
  const currentTitle = () => (container.querySelector('.topbar-title')?.textContent ?? '').trim();
  const visited: string[] = [];
  let reachedSignature = false;

  for (let guard = 0; guard < 60; guard++) {
    const title = currentTitle();
    if (visited[visited.length - 1] !== title) visited.push(title);

    await fillVisibleFields();

    if (container.querySelector('.sigpad-canvas')) {
      // The signature needs a real canvas, which happy-dom has not got, so
      // this is as far as a headless run can drive the form.
      if (!buttonWith('Clear signature')) fail('signature pad rendered without its clear control');
      reachedSignature = true;
      break;
    }

    const before = text();
    await click('Next');
    if (text() === before) {
      const unresolved = Array.from(container.querySelectorAll('.form-error button'))
        .map((b) => (b.textContent ?? '').trim())
        .join(' | ');
      fail('stuck on "' + title + '" - ' + (unresolved || 'no summary shown'));
      break;
    }
  }

  if (!reachedSignature) fail('never reached the signature screen');
  if (visited.join('|') !== expectedScreens.join('|')) {
    fail('screens were ' + visited.join(' > ') + ', expected ' + expectedScreens.join(' > '));
  }

  console.log('  ' + visited.length + ' screens: ' + visited.join(' > '));

  await act(async () => root.unmount());
  container.remove();
  try {
    window.sessionStorage.clear();
  } catch {
    /* nothing stored */
  }
}

/* Run every form ---------------------------------------------------------- */

for (const form of forms) {
  console.log('\n' + form.name);
  await runForm(
    form.name,
    form.sections.map((s) => s.title),
  );
}

console.log('\n' + (problems === 0 ? 'RESULT: PASS' : 'RESULT: FAIL (' + problems + ' problems)'));
await window.happyDOM.close();
process.exit(problems === 0 ? 0 : 1);
