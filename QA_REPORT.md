# NEET Practice Lab 3.1.0 — layered build and verification report

Date: 1 December 2026

## Release status

**Layered development build — not production-certified.** The new page structure and existing deterministic core logic passed the automated Node checks. A fresh interactive browser run was attempted but the environment blocked local browser navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); therefore this report does not claim a successful end-to-end browser, Firebase, PDF/OCR CDN, or physical Android test.

## Layers completed in this release

### Layer 1 — existing app foundation retained
- Existing dashboard, test centre, PDF study library, analytics and settings remain in place.
- Existing test engine, local persistence, backup/restore, IndexedDB PDF storage, Firebase integration points and service worker were retained.
- Navigation now routes across the new views using the same page-view mechanism.

### Layer 2 — dedicated student pages added
- **Question bank:** searchable question text/options/chapter/topic, with subject, class and difficulty filters; displays source, NCERT reference, answer and explanation.
- **NCERT library:** dedicated Class 11/12 Physics, Chemistry and Biology entry points, linked to NCERT's official textbook catalogue and ePathshala. NCERT's catalogue is the official portal and advises against republication of textbook content. The app links to it rather than bundling copyrighted books.
- **Alerts & reminders:** in-app study alerts based on empty question bank, unfinished PDF extraction, local-only data and latest test performance. The page clearly states that push and scheduled notifications are not enabled.
- **Mobile navigation:** all eight views are reachable from a horizontally scrollable bottom navigation bar.

### Layer 3 — integration boundaries documented
- Google sign-in and Firestore remain optional and require the user's own Firebase configuration.
- PDF files remain on-device in IndexedDB; cloud sync does not upload PDF binaries or extracted PDF text.
- PDF question creation remains prompt-assisted. The app does not claim to contain a paid AI model or silently send student content to an AI provider.
- Admin controls are **not exposed as a client-side pretend feature**. A real admin page requires server-verified Firebase custom claims and privileged server endpoints; it is not safe to implement authorization only in browser JavaScript.

## Fresh verification performed on this release

- `node --test core.test.mjs qa/pages.test.mjs` — **18/18 passed**.
- `node qa/run-100.mjs` — **100/100 complete regression repetitions; 1,800/1,800 test cases passed; 0 failures; 10,000 inner property iterations**.
- `node --check core.js` — passed.
- Extracted inline application module from `index.html`; `node --check` — passed.
- `node --check sw.js` — passed.
- `manifest.webmanifest` parsed as JSON — passed.
- HTML static scan — duplicate IDs: 0; every navigation destination has a matching view section.
- Page checks — Question Bank controls, all six NCERT class/subject entry points and Alerts disclosure found.
- ZIP integrity — checked after packaging.

## Browser/device verification limits

A Chromium smoke test was attempted at a 390 × 844 mobile viewport, but the environment blocked both local HTTP and file navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. No interactive browser pass is claimed. No physical Android device, Firebase Emulator, real Google login, or live Firestore sync was available for this run. The earlier `BROWSER_RUNS.json` describes older simulated smoke runs with stubbed remote services; it is not evidence that live PDF.js, Tesseract, Firebase or Android behavior works.

## Existing features retained

- Timed and untimed practice tests; NEET +4/−1 and custom marking.
- Answer selection, question palette, bookmarking for review, autosave/recovery, timed auto-submit and test history.
- Detailed analytics for question, subject, chapter, topic, class, difficulty, source, answer changes, repeated mistakes and time.
- 24 original NCERT-style starter questions. They are not official NEET PYQs and do not cover the full syllabus.
- JSON question import, data export and validated backup/restore.
- PDF binaries stored locally in IndexedDB. Selectable text extraction uses PDF.js; scanned pages use Tesseract OCR with English, Hindi or bilingual selection.
- Optional Google sign-in and Firestore sync for question bank and test history, once configured.

## Not verified / setup required

- `firebase-config.js` contains placeholders. Configure Firebase Authentication (Google), Authorized domains, Firestore and publish `firestore.rules` before sign-in/sync can work.
- Firebase Emulator rules/auth tests have not been executed.
- PDF.js/Tesseract CDN delivery, worker loading, OCR language data and WebAssembly execution have not been verified in a live browser.
- No real selectable-text or scanned PDF fixture was processed through the app in this environment.
- Push notifications require Firebase Cloud Messaging plus server-side token delivery and are not enabled.
- Admin page requires server-verified roles/custom claims and backend endpoints and is not enabled.
- No physical Android installability, offline or touch test was possible.
- Firebase Cloud Storage is not part of this no-required-billing design; PDFs stay local to avoid requiring paid storage.

## Next layers

1. **Layer 3A — account and cloud:** configure a Firebase test project, validate Google redirect flow on Android, Firestore Emulator rules, sync conflicts, backup/restore and multi-device data merge.
2. **Layer 3B — PDF/OCR:** run fixture-based tests for selectable PDFs, scanned English, scanned Hindi, bilingual scans, malformed files, large files and page-limit handling in Android Chrome.
3. **Layer 4 — secure admin and notifications:** implement server-verified admin roles, moderation/audit logs and FCM push only after the backend is configured.
4. **Layer 5 — release QA:** run the full student journey on a real Android device and publish only after all critical checks pass.

Do not publish this as fully verified until the live checks above pass.
