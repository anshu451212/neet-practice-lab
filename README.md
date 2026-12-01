# NEET Practice Lab 3.1.0

A mobile-first, Android-installable NEET practice PWA. This replacement package adds detailed test-attempt records, expanded performance analytics, NCERT textbook catalogue links, a small prebuilt NCERT-style starter bank, safer imports, local PDF storage, Google/Firebase sync hooks, and a restricted service-worker cache.

> **Honest scope note:** this is an installable Progressive Web App (PWA), not a signed native Android APK. The starter bank currently contains 24 original NCERT-style questions (four per Class 11/12 × Physics/Chemistry/Biology combination). They are not official NEET PYQs and are not a complete syllabus bank. Do not treat generated starter content as an authoritative answer key without checking it against NCERT and a trusted teacher/source.

## Pages in 3.1.0

- Dashboard
- Test centre
- Question bank — searchable and filterable
- NCERT library — official Class 11/12 PCB links
- PDF library — local PDF storage and extraction/OCR workflow
- Alerts & reminders — in-app study reminders (push is not enabled)
- Analytics
- Settings and account backup

See `LAYERED_IMPLEMENTATION_PLAN.md` for the next development layers and `QA_REPORT.md` for exactly what was and was not tested.

## Replace the GitHub Pages project

1. Download and extract the ZIP.
2. Replace the files in the root of `Anshu451212/neet-practice-lab` with the files in this folder. Include `core.js` and `icon.svg`; they are now required by the app.
3. Open `firebase-config.js` and replace the placeholder values with the **Firebase Web App config** from Firebase Console → Project settings → Your apps. It is normal for this web config to be visible in a client app. Never add a service-account JSON, private key, or admin credential.
4. In Firebase Authentication, enable Google sign-in and add the exact GitHub Pages hostname under Authorized domains.
5. Create Firestore and publish the included `firestore.rules` rules.
6. Commit the replacement files to the branch/folder used by GitHub Pages (commonly `main` and the repository root).
7. Open the site over HTTPS, refresh, then use the browser menu → **Add to Home screen** / **Install app** on Android Chrome.

If the prior version remains visible, update the deployed files and refresh the site after the new service worker activates. The v3 service worker caches only the app shell; it does not cache Firebase requests, external downloads, or user PDFs.

## Files

- `index.html` — app interface and runtime logic
- `core.js` — validated question/attempt models, backup validation, active-session recovery, scoring, analytics
- `core.test.mjs` — Node built-in regression tests (`node --test core.test.mjs`)
- `qa/run-100.mjs` — repeat the complete regression suite 100 times (`node qa/run-100.mjs`)
- `BROWSER_RUNS.json` and `STATIC_CHECKS.json` — recorded dry-run and static-check results
- `firebase-config.js` — Firebase Web App configuration template
- `firestore.rules` — per-user Firestore rules for backups, question-bank items, attempt summaries, question snapshots and event records
- `sw.js` — app-shell-only service worker
- `manifest.webmanifest` and `icon.svg` — install metadata and icon
- `QA_REPORT.md` — executed test summary and remaining limitations

## NCERT textbooks (Classes 11 and 12 · PCB)

The Study Library includes subject-specific official NCERT catalogue links for all six combinations: Class 11/12 Physics, Chemistry and Biology. Physics and Chemistry include separate Part I and Part II links; Biology links to its book page. Choose the language on NCERT, open the chapter or complete-book PDF, then use **Add PDF** in this app. ePathshala is also linked as an official NCERT/CIET e-book source.

The project intentionally links to the official sources instead of bundling or re-hosting NCERT PDFs. Check the current NCERT terms and use its own download links; do not redistribute textbook files from this repository without permission.

## Question bank and tests

- Load the 24 built-in original NCERT-style questions from **Test centre → Load prebuilt NCERT-style bank**.
- Create tests by class, subject, chapter and difficulty; choose timed/untimed mode, question count and the NEET (+4/−1) or custom marking scheme.
- Import your own trusted question sets as a JSON array. Each question should contain `question`, four `options`, and an integer `answer` from 0 to 3. Tags such as `classLevel`, `subject`, `chapter`, `topic`, `difficulty`, `sourceType`, `pyqYear`, `ncertReference` and `explanation` are supported.
- `sourceType: "pyq"` is a user-provided source label; the app does not independently authenticate uploaded PYQs. Keep authentic previous-year questions distinct from generated practice questions.
- The **Create question-generation prompt** tool can prepare an NCERT-grounded prompt from extracted PDF text. This package does not call a paid AI API or generate new content in the background. Use an AI service you already have access to, review the result, then import its JSON.

## What every submitted test stores

Each attempt has a unique attempt ID, reusable test ID, attempt number, title/type, selected filters, mode, timestamps, planned/elapsed duration, marking scheme, score, maximum score, accuracy, and auto-submit status. It also stores a question-by-question snapshot: question text/options, class, subject, chapter/topic, difficulty/source tags, NCERT reference, correct and selected answers, correct/incorrect/skipped/ungraded status, review flag, time spent, answer-change history, and explanation. Answer-change and mark-toggle events are separately recorded.

Older attempts are retained as separate records. Imported summary scores are recalculated from saved question snapshots when those snapshots exist, instead of trusting editable summary fields.

## Analytics

The analytics page calculates overall and per-attempt results, average score, best accuracy, time spent, class/subject/chapter/topic performance, difficulty/source performance, correct/incorrect/skipped/ungraded counts, answer-change totals, repeated incorrect questions, time bands, per-status time averages, weak-question review priorities and a recent attempt timeline. Individual reports show the saved question snapshot and answer-change details.

Analytics are based only on saved attempts. A topic or chapter without tagged question attempts will not produce meaningful coverage data. Do not interpret a small starter-bank sample as a predictive NEET rank.

## Data storage, sync and backup

- Questions, test attempts and settings are stored in browser local storage. Active test answers, answer-change logs, timer state and the current question index are persisted so an interrupted practice session can be recovered.
- PDF binaries are stored in IndexedDB on the current device. PDFs are not uploaded to Firebase and are not embedded in the JSON backup; keep a separate copy of original PDFs when moving devices.
- With Firebase configured and Google sign-in enabled, **Sync now** merges local and remote question-bank items and attempt records. Each submitted attempt is represented by a small summary document plus separate per-question and event documents, avoiding one oversized Firestore document. The rules restrict records to the authenticated user's own path.
- The current sync merges records; deleting a question locally does not automatically delete the remote copy. Use the account's Firebase console to manage cloud data deliberately.
- Export JSON backups regularly. Restore accepts validated backup JSON up to 50 MB. Individual question imports are limited to 10 MB; question imports are capped at 10,000 items. The app currently accepts PDFs up to 80 MB and caps text/OCR processing at 1,200 pages.

## PDF extraction and OCR

PDF.js extracts selectable text. Pages with little extracted text can be sent through Tesseract OCR using the selected English, Hindi or English + Hindi model. The PDF/OCR libraries and OCR model are external CDN resources, so first use requires an internet connection. OCR accuracy varies with scan quality, page orientation, diagrams and mathematical notation; always verify extracted formulas and symbols. This app extracts text for revision and prompt preparation; it is not a full PDF annotation suite.

## Free-tier and platform notes

The app itself is static and can be hosted on GitHub Pages. Firebase Spark has quotas and service limits; usage beyond its current free allowances may not remain free. Check the provider's current pricing and quotas before large-scale use. A PWA installation is not a Play Store APK; native packaging/signing is not included in this source package.
