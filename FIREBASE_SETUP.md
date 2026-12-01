# Firebase setup (optional)

This app can be used without Firebase. Local questions, attempts and PDFs work in the browser on the current device.

## Google sign-in and Firestore sync

1. Create a Firebase project using the no-cost Spark plan.
2. In Project settings → Your apps, register a Web app and copy its Firebase web configuration.
3. Put the values in `firebase-config.js`. The web config is intended to be public; never put a service-account JSON, private key or admin credential in this file or browser JavaScript.
4. In Authentication → Sign-in method, enable Google.
5. In Authentication → Settings → Authorized domains, add the hostname used by your GitHub Pages site (for this repository it is normally `anshu451212.github.io`).
6. Create a Cloud Firestore database.
7. Publish the included `firestore.rules` rules.
8. Open the deployed app over HTTPS, sign in with Google and press **Sync now**.

The sync code stores question-bank items and completed test history in each signed-in user's Firestore path. It does not upload PDF binaries or extracted PDF text.

## Keep the project no-required-billing

Do not enable Firebase Cloud Storage if the requirement is to avoid a billing account. Firebase's current web setup documentation says Cloud Storage for Firebase requires the Blaze pay-as-you-go plan. PDFs therefore remain in local IndexedDB in this version. Firestore and Authentication have free quotas/limits; check the current Firebase pricing and quotas before relying on high usage.

## Security

- Keep the provided Firestore rules; do not replace them with public read/write rules.
- Never publish service-account credentials or server private keys.
- Use a test account and non-sensitive study data for the first sync.
- Sign out on shared devices.
