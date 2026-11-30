# NEET Practice Lab 2.0

Android-first installable web app for personal NEET practice.

## Publish on GitHub Pages
1. Replace the old repository files with `index.html`, `manifest.webmanifest`, and `sw.js` from this package.
2. Commit changes to the `main` branch, repository root.
3. Keep GitHub Pages set to Deploy from branch → `main` → `/(root)`.
4. Open `https://YOUR-USERNAME.github.io/neet-practice-lab/` in Chrome and use ⋮ → Add to Home screen.

## Included
- Responsive mobile-first interface with light/dark/system theme
- Dashboard, question bank, timed CBT, question palette, mark for review
- NEET +4/−1 and custom marking
- Per-question active-page timing, total question time, result review
- Subject accuracy analytics and JSON backup/restore
- PDF library with browser-side text extraction for text-based PDFs
- Prompt builder for manual AI question generation (no AI API key or paid API embedded)

## Important limitations
- This is a free starter app, not a full native Android app.
- Data is stored in the browser on the device. Clearing browser storage can erase it; export regular backups.
- PDFs are stored locally in browser storage. Large PDFs may exceed browser storage limits.
- Scanned/image-only PDFs need OCR; OCR is not included.
- PDF.js loads from a CDN, so PDF extraction needs internet.
- AI question generation is a manual copy/paste workflow. No AI model is embedded.
- Google sign-in and Firestore backup are inactive until Firebase is configured below.
- This app does not train an AI model on your data.

## Firebase Google login + Firestore cloud sync
The build supports optional Google sign-in and Firestore backup. To activate them: (1) create a Firebase project, (2) add a Web app, (3) enable Google under Authentication → Sign-in method, (4) create a Firestore database, (5) paste the Web App config into `firebase-config.js`, replacing the placeholder values, (6) add your GitHub Pages domain under Authentication → Settings → Authorized domains, and (7) publish the rules in `firestore.rules` from Firestore → Rules. Then upload `firebase-config.js` too. Sign in and use Settings → Sync now. Sync currently backs up question bank, test history and settings; PDF files remain on the device. Never publish service-account keys or admin credentials in this repository. Firebase browser config is not a secret, but Firestore security rules must restrict each user to their own data. Firebase free-tier quotas and terms can change.

A production-ready cloud-sync implementation should be added only after the Firebase project details and security rules are reviewed. Do not put private API keys or service-account JSON in client code.
