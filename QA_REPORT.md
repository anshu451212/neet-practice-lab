# NEET Practice Lab 3.0 — QA and Security Review

## Release decision

**Status: automated regression and browser dry-run passed; external integrations and real-device validation remain unverified.** This is not a claim that the app is perfect, bug-free, or penetration-tested. Do not publish it as a fully verified production release until the items in “Not verified here” have been completed.

## Automated regression

The included Node test suite covers:

- Question schema validation, answer bounds, and safe normalization
- Incorrect/malformed imports and backup shapes
- Correct, incorrect, skipped and ungraded question classifications
- NEET +4/−1 scoring and custom marking behaviour
- Recalculation of score/accuracy from answer snapshots rather than trusting imported summary values
- Question-level answer snapshots, answer-change details and time accounting
- Subject, chapter, topic, difficulty and source analytics
- Repeated-mistake detection, time bands, marked-for-review totals and answer-change summaries
- Duplicate attempt ID remediation during restore
- Active test recovery, current-question position, timer recovery and a custom zero-penalty marking value
- A deterministic 100-iteration scoring → backup validation → analytics regression loop

The final run completed **100 full suite repetitions × 11 tests = 1,100 passing test cases, 0 failures**. The suite also includes a 100-iteration scoring → backup validation → analytics property loop per full suite run, for **10,000 inner property iterations**. `QA_RUNS.json` contains all 100 invocations and their pass/fail counts (11.13 seconds total in the final recorded run).

## Browser dry run

A Chromium headless browser was run at a mobile Android-like viewport (390 × 844, mobile/touch emulation). The dry run covered:

- App boot and starter question-bank loading
- Class/subject/chapter filters and untimed test creation
- Answer selection and answer changes
- Mark-for-review toggles and navigation
- Submission, scoring and saved question snapshots
- Analytics sections and the per-attempt report view
- An imported XSS test payload displayed as text rather than executable markup
- Rejection of a fake PDF with an invalid `%PDF-` signature
- In-progress test persistence and backup validation/restore, including resuming at the saved question index

Three fresh browser dry runs passed on the final source snapshot, with no runtime issues. `BROWSER_RUNS.json` records all three runs and their test summaries. The harness uses an in-memory `localStorage` shim because the execution environment blocks local/file-origin storage. PDF.js, Tesseract and remote Firebase modules are stubbed/not connected in this harness. This is a UI/runtime simulation, not an Android device test.

## Issues found and fixed during the rebuild

1. Skipped questions were being at risk of being counted as incorrect; the normalized result model now separates correct, incorrect, skipped and ungraded.
2. Imported attempt summary values could be inconsistent with question answers; when question snapshots exist, scores and accuracy are recalculated from those snapshots.
3. Duplicate attempt IDs in imported backups could cause cloud document collisions; restore now makes duplicate IDs unique.
4. Restoring an active test could return the student to question 1; the current question index is now stored and restored.
5. A custom incorrect-mark value of zero could be converted to −1 after a resume; zero is now preserved.
6. Malformed answer-change log entries could invalidate an otherwise usable session; event logs are now filtered and bounded.
7. IndexedDB access opened repeated connections; the PDF database connection is now reused and closed on version changes.
8. The service worker previously had a broader GET cache strategy; it now caches only the app shell and does not cache user PDFs, external downloads or Firebase requests.
9. Cloud sync used merge writes with strict field allow-lists; document writes now replace the document payload, preventing unknown stale fields from surviving an update.
10. The analytics view was expanded to expose class/topic performance, repeated incorrect questions, answer changes, ungraded questions, review flags and time-use breakdowns.

## Additional static checks

- `node --check` passed for `core.js`, the inline application module extracted from `index.html`, and `sw.js`.
- `manifest.webmanifest` parsed as valid JSON; `icon.svg` parsed as valid XML.
- Static scan found no embedded private keys or service-account credentials. Firebase Web config is still placeholder-only.
- Static review enumerated the dynamic HTML rendering sinks; user-controlled content is escaped or passed through normalized/derived values. The XSS browser fixture did not execute.
- Results are summarized in `STATIC_CHECKS.json`.

## Security review performed

- Reviewed all dynamic `innerHTML` paths; untrusted text fields used in rendered HTML are escaped.
- Tested a malicious imported subject/question payload in the browser harness; it did not execute.
- Question JSON and backup JSON have file-size, record-count and field-shape limits.
- Question imports require four non-empty options and an answer index from 0 to 3.
- PDF uploads require a PDF MIME/extension indication plus a `%PDF-` file signature; size is limited to 80 MB and extraction is limited to 1,200 pages.
- PDF.js is configured with `isEvalSupported:false`.
- Firestore rules constrain access to the authenticated user's own records and whitelist document fields for question-bank, attempt, question-snapshot, event and backup documents.
- Service-worker caching is restricted to same-origin app-shell resources.
- No private key or service-account credential is included. `firebase-config.js` intentionally contains placeholders.

## Not verified here — required before production use

- **Firebase:** the project has no real Firebase config in the source package. Google login, Firestore reads/writes, rules deployment and cross-device sync were not exercised against your Firebase project. Deploy the rules and test with the Firebase Emulator or a disposable Firebase project before storing real study data.
- **Android device:** Chromium mobile emulation is not a physical Samsung/Android test. Install from an HTTPS GitHub Pages URL and test back navigation, app install, storage permissions, lifecycle/background behaviour and device compatibility.
- **PDF/OCR:** the browser harness rejects a fake PDF but does not run the real PDF.js/Tesseract engines against normal and scanned NCERT PDFs. OCR currently uses English; formulas, diagrams and mathematical symbols need manual verification.
- **NCERT content:** the app links to the official NCERT/ePathshala catalogue. Textbook PDFs are not bundled; download them from the official source and add them in the app. This avoids redistributing copyrighted files.
- **Question-bank coverage:** the bundled bank has 24 original NCERT-style questions, four per Class 11/12 × PCB subject combination. It is a starter dataset, not a complete question bank or a set of authentic NEET PYQs. The `pyq` source label on imported questions is user-supplied and is not independently authenticated.
- **Penetration testing:** the security work here is source review plus negative-input/browser checks. It is not a formal penetration test, Firebase rules emulator test, dependency audit or third-party security certification.
- **Cloud deletes/PDF cloud backup:** current cloud sync merges question and attempt records; local question deletion does not automatically delete the remote copy. PDF binaries remain in device IndexedDB and are not cloud-synced or contained in JSON backups.

## Before public release checklist

- [ ] Insert the Firebase Web App config (never admin credentials).
- [ ] Enable Google Authentication and set Authorized domains.
- [ ] Deploy `firestore.rules`; exercise owner/non-owner access in the Firebase Emulator.
- [ ] Test cloud sync with a disposable account on two devices and confirm attempt history.
- [ ] Test at least one real selectable-text NCERT PDF and one scanned PDF.
- [ ] Install from the HTTPS GitHub Pages URL on the target Android phone and verify all pages.
- [ ] Review every starter question and answer against NCERT; import authenticated PYQs with source/year metadata if available.
- [ ] Keep separate copies of PDFs and regular JSON backups.
