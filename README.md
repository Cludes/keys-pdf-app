# Patient registration kiosk

A tablet form for the waiting room. A patient works through ten screens, signs
with a finger, and the app produces a completed A4 PDF of their answers for the
practice to file.

Everything runs in the browser. There is no backend, no database and no
third-party service, so patient answers never leave the tablet unless you point
the app at your own endpoint.

## Running it

```
npm install
npm run dev        # development, http://localhost:5173
npm run build      # production bundle into dist/
npm run preview    # serve the production bundle on the LAN
```

`dist/` is plain static files. Host it on any web server, or open it from the
tablet's own storage. On the tablet, open the URL and use **Add to home screen**
so it launches fullscreen without browser chrome.

## Editing the questions

All questions live in one file: `src/form/schema.ts`. Each screen is a section,
each question is a field:

```ts
{
  id: 'lastTetanus',
  label: 'Year of your last tetanus booster',
  type: 'text',
  inputMode: 'numeric',
  maxLength: 4,
  width: 'third',
}
```

The screen layout, validation and the PDF are all generated from this, so
adding a question means adding one entry. Field types are `text`, `textarea`,
`date`, `tel`, `email`, `number`, `select`, `radio`, `checkbox`,
`checkboxGroup`, `signature` and `statement` (a block of policy wording with no
input).

Useful options:

| Option | What it does |
| --- | --- |
| `required` | Blocks the Next button until answered |
| `showIf` | Only show the question when a predicate over the answers passes |
| `otherOption` | Reveals a free-text box when that choice is picked |
| `pattern` | Format check, with the message shown to the patient |
| `width` | `full`, `half` or `third` of the row |
| `help` | Grey hint under the question |
| `pdfLabel` | Shorter label to use in the PDF |

After editing, run `npm run check` (below).

## Practice details

`src/config.ts` holds the practice name, address, ABN, phone and the kiosk
behaviour. These appear on the welcome screen and in the PDF header.

`kiosk.idleTimeoutSeconds` (default 240) clears a part-completed form after a
patient walks away, with a 30-second warning first, so the next person cannot
read their answers.

## What happens on submit

By default the PDF downloads to the tablet. That is fine for testing but not
much use on a kiosk, so set a destination:

```
# .env
VITE_SUBMIT_URL=https://intake.example.com.au/api/forms
```

The app then POSTs the PDF as `multipart/form-data` with the file under `file`
and the patient's name under `patient`. Anything that accepts a file upload
works: a small script on the practice server, a scanning inbox, or the
document-upload endpoint of your clinical software.

## Privacy notes

These are deliberate choices, not oversights:

- Answers are held in memory and mirrored to `sessionStorage`, never
  `localStorage`, so they do not survive the browser session. Set
  `kiosk.keepDraft = false` to keep the tablet's storage untouched entirely,
  at the cost of losing a form if the tab is reloaded.
- The draft is cleared on submit, on idle timeout, and when the patient taps
  Start again.
- The confirmation screen returns to the welcome screen after 25 seconds so a
  patient's name is not left on display.
- Serve the app over HTTPS if it is not loaded from the tablet itself. The
  submit endpoint should be HTTPS in all cases.

The form collects health information. Whoever runs it is responsible for the
Privacy Act obligations that follow; the collection statement in the consent
section is a starting point and should be checked against the practice's own
privacy policy before use.

## Checks

```
npm run check
```

Two headless checks, no browser needed:

- **`check:pdf`** builds a PDF from a filled sample patient, then reads the text
  back out of it. It asserts the conditional questions resolved correctly, that
  a blank form still fails validation on every required field, that every answer
  was actually drawn, and that no text landed off-page or in the footer.
- **`check:ui`** mounts the real app in a DOM and drives it screen by screen:
  it checks an empty section is refused, that all ten screens appear in order,
  and that the signature pad renders.

Run both after editing `schema.ts`.

## Known limits

- The PDF uses the standard Helvetica fonts, which cover Latin-1 only. Names
  with diacritics are folded to their nearest Latin form (`Nguyễn` prints as
  `Nguyen`) rather than losing characters. Scripts with no Latin form - Chinese,
  Arabic, Thai - cannot be drawn at all. To support those, embed a Unicode TTF
  with `@pdf-lib/fontkit` in place of the `StandardFonts` in
  `src/pdf/generatePdf.ts`.
- The signature is captured as an image of what was drawn. It is not a
  cryptographic signature and carries no more legal weight than ink on paper.
- There is no admin screen. Question changes are code changes.
