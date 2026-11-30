# NEET Practice Lab 2.2 — Complete replacement package

This package contains the complete six-file GitHub Pages project: modern mobile-first interface, app shell, Firebase config template, Firestore rules, and service worker.

## Replace the repository files
1. Download and extract this ZIP on your Android device or computer.
2. Open your GitHub repository `Anshu451212/neet-practice-lab`.
3. Replace the repository-root files with the six files from this folder. Upload all six files together and allow GitHub to replace files with the same names.
4. Before committing, open `firebase-config.js` and put back your own Firebase Web App values from Firebase Console → Project settings → Your apps. The included file is only a placeholder template.
5. Commit the changes to the branch/folder used by GitHub Pages (usually `main` and `/root`).
6. Open your GitHub Pages app and refresh. If the old interface remains, clear the site's cached data or unregister the old service worker, then reload.

## Files included
- `index.html` — modern interface and app logic
- `manifest.webmanifest` — installable web app metadata
- `sw.js` — service worker and cache
- `firebase-config.js` — Firebase Web App config template (must be filled with your project values)
- `firestore.rules` — per-user Firestore rules
- `README.md` — setup instructions

## Firebase setup reminders
- Enable Google in Firebase Authentication.
- Add your GitHub Pages hostname to Firebase Authentication → Settings → Authorized domains.
- Create Firestore and publish the included rules.
- Keep your real Firebase Web App config in `firebase-config.js`. Firebase web config is intended for client apps; never upload service-account JSON or admin credentials.

## Data and PDF note
PDF files remain stored locally in the browser on the device. The existing cloud sync backs up supported app data such as questions, tests, and settings; it does not upload the PDF binaries. PDF.js and Tesseract OCR require an internet connection to load their libraries on first use. Browser storage can be cleared by the user or browser, so export backups regularly.

This is an Android-friendly installable web app hosted on GitHub Pages, not a native APK. Firebase free-tier quotas and terms may change.


Visual redesign: a distinct deep-green and mint study workspace, large welcome banner, cleaner action tiles, revised cards and mobile navigation. Existing application logic and feature IDs are retained.
