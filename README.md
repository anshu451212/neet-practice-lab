# NEET Practice Lab (Android PWA starter)

This is a free, installable, Android-friendly web app starter. It is not already deployed and Google sign-in/cloud sync will not work until you create and configure your own Firebase project.

## What works immediately
- Mobile-friendly CBT layout with question palette, save/next, previous, mark-for-review and full-test countdown.
- Per-question elapsed time (active visible time), total test time, +4/-1 NEET scoring or custom scoring.
- Subject/chapter grouping, accuracy and per-question result table.
- Browser-side PDF text extraction (text-based PDFs; scanned PDFs need OCR).
- AI question workflow that copies a prompt to Gemini/ChatGPT. Paste the returned JSON into the app.
- Local test history and JSON export/import.
- Installable PWA shell.

## Run on Android
1. Host this folder on a static HTTPS host (GitHub Pages is one free option).
2. Open the HTTPS URL in Chrome on Android.
3. Chrome menu ⋮ -> Add to Home screen / Install app.

You can test locally with a static server, but service workers and Google auth require HTTPS or localhost.

## Google cloud sync setup (free-tier Firebase)
1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web app and copy its Firebase config.
3. Authentication -> Sign-in method -> enable Google.
4. Authentication -> Settings -> Authorized domains -> add your deployed host.
5. Firestore Database -> Create database. Start in production mode.
6. Firestore Rules: use the rules below, replacing nothing (the UID path is scoped to the signed-in account):

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/tests/{testId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}

7. Paste the Firebase web config JSON into Settings -> Cloud & settings -> Save config.
8. Tap Sign in with Google, then Sync tests now.

Firebase Authentication and Cloud Firestore have no-cost Spark quotas, but quotas and terms can change. Do not enable billing, Storage, paid extensions or other billable services. Cloud sync stores question text, answer keys and attempts in your Firestore account. The PDFs themselves are not uploaded.

## AI question workflow
- Upload a PDF in Create test. Text extraction happens in the browser.
- Tap Create AI question-generation prompt, then Copy prompt.
- Open Gemini or ChatGPT in another tab, paste the prompt and request valid JSON only.
- Copy the JSON response and paste it into Questions JSON.
- JSON schema:

{
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": 0,
      "subject": "Biology",
      "chapter": "Cell Biology",
      "topic": "Cell organelles",
      "difficulty": "Easy",
      "explanation": "Why the answer is correct"
    }
  ]
}

`answer` is zero-based (0=A, 1=B, 2=C, 3=D). Use null when the source does not establish an answer. Review generated answers against NCERT/trusted sources before attempting.

## Limitations / important notes
- AI generation is not embedded in the app: this avoids API fees and exposing an API key. You use the free web app of an AI provider manually, subject to its free usage limits and age/account requirements.
- OCR for scanned/image PDFs is not included.
- Cloud sync is manual (tap Sync tests now); no background sync.
- The current cloud sync uploads test records and merges remote-only tests; if the same test is edited on two devices, latest-write conflict handling is not implemented.
- A full 180-minute NEET paper can be configured, but app scoring defaults can be changed in Settings.
- Timing is accumulated while the page is visible. Leaving the app pauses the question timer; returning resumes it.
- Google login requires your own Firebase configuration. Never share your Firebase config together with private account credentials. Firebase web config is not a password; Firestore security rules protect user records.
- This starter has not been independently security-audited or load-tested.
