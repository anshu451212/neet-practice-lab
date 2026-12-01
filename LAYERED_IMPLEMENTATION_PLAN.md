# Layered implementation plan

## Layer 1 — foundation (retained)
- Shared shell, theme, responsive layout, navigation, local data persistence.
- Test engine, question validation, scoring, analytics and backup/restore.
- PDF metadata in local storage and PDF binaries in IndexedDB.
- Firebase integration points and PWA shell.

## Layer 2 — student-facing pages (added in 3.1.0)
- Dashboard.
- Test centre.
- Question bank with search and filters.
- NCERT library linking to official Class 11/12 PCB catalogues.
- PDF library with text extraction/OCR workflow.
- Alerts & reminders (in-app only).
- Analytics.
- Settings/account and backup.

## Layer 3 — real service integrations (requires project credentials and live tests)
- Firebase Google authentication and Firestore sync.
- Firebase Emulator tests for ownership and access rules.
- PDF/OCR fixture tests in Android Chrome.
- Optional AI provider through a server-side endpoint; never expose API secrets in browser code.

## Layer 4 — privileged features (not shipped as fake client-side UI)
- Admin page protected by server-verified Firebase custom claims.
- Moderation and audit logs through privileged backend functions.
- Push notifications through Firebase Cloud Messaging and server-side token delivery.

## Layer 5 — release validation
- Full test suite, regression cycles, Android Chrome, PWA install/offline, touch and orientation tests.
- Full student workflow: sign-up → NCERT → PDF upload → extraction → question drafting → test → submission → analytics → cloud sync.
- Record actual outcomes; do not mark blocked or unexecuted tests as passed.
