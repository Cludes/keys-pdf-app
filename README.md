# Practice forms kiosk

A tablet kiosk for the waiting room. The patient picks a form from the front
screen, works through it, signs with a finger, and the app produces a completed
A4 PDF for the practice to file.

Everything runs in the browser. No backend, no database, no third-party
service, so patient answers never leave the tablet unless you point the app at
your own endpoint.

## Running it

```
npm install
npm run dev        # development, http://localhost:5173
npm run build      # production bundle into dist/
npm run preview    # serve the production bundle on the LAN
npm run check      # headless checks, no browser needed
```

`dist/` is plain static files. Host it on any web server, or open it from the
tablet's own storage. On the tablet, open the URL and use **Add to home
screen** so it launches fullscreen without browser chrome.

## Deploying

Live at **https://key-app.pages.dev** (Cloudflare Pages, direct
upload).

```
npm run deploy     # builds, then publishes to production
```

Needs `CLOUDFLARE_API_TOKEN` in the environment. The project's
`production_branch` is `master` and the deploy script passes
`--branch=master` explicitly.

That flag matters. `wrangler pages deploy` takes the branch from git, and if it
does not match the project's production branch it publishes a **preview** while
still printing "Deployment complete" and a working URL - so the live domain
silently never changes. After deploying, check the production domain rather
than the URL wrangler prints:

```
curl -s https://key-app.pages.dev/ | grep -o 'assets/index-[^"]*'
```

and confirm the hashes match `dist/assets/`.

## How the forms are put together

Three layers, each editable on its own.

```
src/form/
  forms/index.ts     the 5 forms, each a list of section modules
  sections/*.ts      one module per screen
  common.ts          validation patterns and option lists shared by modules
  alerts.ts          what gets flagged at the top of the PDF
```

**A form is just an ordered list of modules**, so modules are shared rather
than copied:

| Form | Modules |
| --- | --- |
| Treatment record | identity, treatment, signOff |
| Procedure consent | identity, procedureConsent, signOff |
| Vaccination consent | identity, vaccination, signOff |
| Repeat prescription | identity, prescription, signOff |
| New patient registration | patient, contact, emergency, medicare, previousCare, medical, medications, lifestyle, consent, declaration |

`identity` and `signOff` appear in four forms each. Editing one of those files
changes all four at once.

### Common edits

| To do this | Edit this |
| --- | --- |
| Change a question's wording | that module in `sections/` |
| Add or remove a question | that module's `fields` array |
| Add a form | add an entry to `forms/index.ts` |
| Remove a form from the menu | delete or comment out its entry there |
| Reorder the screens in a form | move a module in its `sections` list |
| Change the practice name or branding | `src/config.ts` |

### Writing a question

```ts
{
  id: 'lastTetanus',
  label: 'Year of your last tetanus booster',
  type: 'text',
  inputMode: 'numeric',
  maxLength: 4,
  pattern: YEAR,
  width: 'third',
}
```

Field types: `text`, `textarea`, `date`, `dateParts`, `tel`, `email`, `number`,
`select`, `radio`, `checkbox`, `checkboxGroup`, `signature`, and `statement`
(a block of policy wording with no input).

| Option | What it does |
| --- | --- |
| `required` | Blocks Next until answered |
| `showIf` | Only show when a predicate over the answers passes |
| `otherOption` | Reveals a free-text box when that choice is picked |
| `pattern` | Format check, with the message shown to the patient |
| `width` | `full`, `half` or `third` of the row |
| `help` | Grey hint under the question |
| `pdfLabel` | Shorter label to use in the PDF |

Modules import what they need from `sections/deps.ts` in one line, so a new
module can be written by copying an existing one.

## What happens on submit

The PDF is generated in the browser, then:

1. **Downloaded to the device.** `kiosk.downloadCopy` in `src/config.ts` is on
   by default. The confirmation screen also shows a **Download the PDF** button,
   because a browser can silently refuse a download it did not treat as
   user-initiated - so there is always a way to get the file. The file stays
   available until the patient taps Finish or the screen times out.
2. **POSTed to the practice**, if you configure somewhere to send it.

To have it delivered as well as downloaded, set a destination:

```
# .env
VITE_SUBMIT_URL=https://intake.example.com.au/api/forms
```

The app then POSTs `multipart/form-data` with the PDF under `file`, the
patient's name under `patient`, and the form id under `form`. Anything that
accepts a file upload works: a script on the practice server, a scanning inbox,
or the document-upload endpoint of your clinical software.

Both can run at once: with a submit URL set and `downloadCopy` left on, the
practice gets the file and the patient keeps a copy.

## The PDF

A4, laid out as a clinical document rather than a dump of answers:

- **Identity band** under the header carrying patient, date of birth and the
  date completed, so the identifiers are not buried among the answers.
- **Running header** on every continuation page repeating the form and the
  patient, so a page that comes loose from a file still identifies itself.
- **Signature block** with the printed name and date beneath the mark.
- Section headings carry an accent edge; the practice details and form name
  sit in the header, with a page count and confidentiality line in the footer.

To see it, `npm run shots:pdf` renders every sample PDF to `.pdfshots/`.
`npm run shots` does the same for the on-screen pages, into `.shots/`. Both
drive real rendering engines, so they show what a patient and the practice
actually get rather than what the CSS or the drawing code implies.

**Clinical alerts.** Anything a clinician should not have to hunt for is
repeated in a box at the top of page 1: allergies, adverse reactions, pregnancy,
blood thinners, interpreter and access needs, and non-standard billing. The
rules live in `src/form/alerts.ts` and the box is not drawn at all when there is
nothing to flag.

## Privacy notes

Deliberate choices, not oversights:

- Answers are held in memory and mirrored to `sessionStorage`, never
  `localStorage`, so they do not survive the browser session. Set
  `kiosk.keepDraft = false` to leave tablet storage untouched entirely, at the
  cost of losing a form if the tab is reloaded.
- The draft is cleared on submit, on idle timeout, and when the patient
  discards it on the front screen.
- `kiosk.idleTimeoutSeconds` (default 240) wipes a part-finished form after a
  patient walks away, with a 30 second warning first, so the next person cannot
  read their answers.
- The confirmation screen returns to the front screen after 25 seconds so a
  patient's name is not left on display.
- Serve over HTTPS if the app is not loaded from the tablet itself. The submit
  endpoint should be HTTPS in all cases.

The forms collect health information. Whoever runs the kiosk is responsible for
the Privacy Act obligations that follow. The consent wording, the fee policy
and the vaccination aftercare advice are all starting points and should be
checked against the practice's own policies before real patients see them.

## Checks

```
npm run check
```

Two headless checks, no browser required. Both iterate over every form in the
registry, so adding a form or a question is covered without editing them.

- **`check:pdf`** fills each form automatically, renders the PDF, then reads the
  text back out of it. It asserts required fields are enforced on a blank form,
  that conditional questions resolve, that every question's label reaches the
  page, that nothing is drawn off-page or into the footer, that the treatment
  record stays one page, that the Medicare check digit works, that diacritics
  fold rather than vanish, and that the alerts panel appears and stays away when
  it should. Sample PDFs are written to `.pdfcheck/`.
- **`check:ui`** mounts the real app in a DOM and drives each form from the hero
  page to its signature screen, checking an empty screen is refused with a
  summary naming the questions, and that the screens appear in the expected
  order.

## Accessibility and input

- Every tappable target is at least 56px.
- Radio and checkbox questions are real `fieldset`/`legend` groups.
- Failing a screen shows a summary at the top that takes focus and links to
  each question; focus moves to the heading when the screen changes.
- Date of birth is three numeric boxes rather than a date picker, which opens
  on today and makes an older patient scroll back decades.
- The Medicare check digit is validated, so a mistyped number is caught at the
  kiosk rather than becoming a rejected claim.

## Known limits

- The PDF uses the standard Helvetica fonts, which cover Latin-1 only. Names
  with diacritics fold to their nearest Latin form (`Nguyễn` prints as
  `Nguyen`) rather than losing characters. Scripts with no Latin form - Chinese,
  Arabic, Thai - cannot be drawn at all. To support those, embed a Unicode TTF
  with `@pdf-lib/fontkit` in place of the `StandardFonts` in
  `src/pdf/generatePdf.ts`.
- The signature is an image of what was drawn. It is not a cryptographic
  signature and carries no more legal weight than ink on paper.
- There is no admin screen. Changing a question is a code change.

## Licence

Copyright (c) 2026 Cludes. All rights reserved. This project is not open source: you may read the code and run it privately for yourself, but you may not copy, re-host, rebrand or reuse any part of it without written permission. Third-party material stays under its owners' terms. See [LICENSE](LICENSE) for the full terms.
