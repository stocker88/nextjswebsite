# Firebase web campaigns

Browser consent is required. After consent, the website registers the same
PushSubscription and service worker with Firebase Messaging using `register()`
(Firebase Installation ID registration). Existing consenting browsers register
on their next visit to an updated core page. The imported VAPID pair matches the
native Web Push sender; older Firebase keys were retained.

## Sending

- In Firebase Messaging, target the **stocker-web** web app for public campaigns.
- No custom audience defaults to `everyone`.
- Set custom data `topic=results` or `topic=insights` for those preferences.
- Do not use web campaigns for Pro/Ultra-only content. Paid alerts continue through
  the existing server-verified sender. Explicit paid audiences/types are rejected
  by the web campaign handler.
- The worker verifies its current enabled registration with the backend before
  displaying a Firebase campaign. Members retain their existing preferences;
  guests receive only everyone/results/insights. Verification failures deny display.
- For an existing server-issued alert, optional custom data `desktopAlert=<64 hex
  job ID>` preserves the receipt/membership-checked click destination. Other
  campaign links are ignored; general campaigns open the existing app handoff.

## Duplicates and opt-out

Only one worker renders notifications; the FCM SDK automatic-display worker is
not installed. Atomic IndexedDB receipts suppress repeated message/job IDs for
24 hours, including across worker restarts. Matching title+body from different
delivery paths is suppressed for five minutes. Reuse `desktopAlert` to correlate
the same server alert across both paths beyond that window. Independently authored
campaigns with different IDs and copy cannot reliably be identified as the same
event; do not send a second campaign for an automatically delivered alert.

Turning notifications off removes the backend registration, unregisters Firebase
Messaging, and unsubscribes the PushSubscription. Account changes keep the existing
claim/disable workflow. This does not subscribe browsers to native Pro/Ultra topics.

Check: `node scripts/desktop-push-check.cjs`; backend:
`node --test test/desktopPush.test.js`.
