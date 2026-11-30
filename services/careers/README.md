# Private Firebase careers intake

Applicants can submit only. No list, read, résumé-download, reviewer endpoint or staff access is provided. Existing Firebase/GCP administrators retain infrastructure-level access.

## Storage

Use Firebase project stocker-fcda2 with a **separate named Firestore database `careers-private`**, not `(default)`. The existing app database has broad authenticated-user rules; do not put applicant records there. Deploy the dedicated deny-all Firestore rules using firebase.careers.json. The Admin SDK writes from the backend using IAM.

- `applications/{submissionId}`: structured application fields, verified user ID/email, role, private résumé path/hash/size, receipt status, quarantine status and retention dates.
- `applicationQuotas/{hash}`: per-account and per-browser monthly submission references.
- `requestLimits/{hash}`: short-lived request counters; no raw IP stored.
- A dedicated Firebase Storage bucket with `careers-private` in its name: `quarantine/{submissionId}/resume.pdf`. Use uniform bucket-level IAM and public access prevention. Bind only this bucket to the `careers-private` Firebase Storage target, with deny-all client rules. No download tokens, signed URLs or public URLs are generated.

## Deployment configuration

1. Provision the named database and private Firebase Storage bucket. Deploy only their dedicated rules; do not replace existing app rules.
2. Install this package's locked dependencies; configure CAREERS_BUCKET and CAREERS_DATABASE=careers-private. Give a dedicated runtime service account only the necessary private database/bucket access, without adding human reviewer roles.
3. Provision CAREERS_DEVICE_SECRET and CAREERS_PROXY_SECRET as random secrets of at least 32 characters, plus CAREERS_TURNSTILE_SECRET. Configure TURNSTILE_SITE_KEY for the official website domain. Keep APPLICATIONS_ENABLED=false initially.
4. Deploy only codebase `careers` using firebase.careers.json. Exports: careersIntake, careersRetention. The retention function runs daily at 03:00 UTC.
5. Configure the existing careers Cloudflare Worker to use proxy.mjs, assets.run_worker_first=["/company/careers/api/*"], CAREERS_FUNCTION_URL pointing at careersIntake, and the same CAREERS_PROXY_SECRET. Do not publish until backend configuration and private-access verification succeed. The current production static deployment remains unchanged.
6. Verify a synthetic end-to-end submission, quotas, verified-email enforcement, Turnstile, bucket public-access denial and direct Firebase client read/write denial before enabling APPLICATIONS_ENABLED=true. Production resources were created and deployed on November 30, 2026.

## Protections

Firebase JWT verification, exact same-origin POSTs, signed Secure HttpOnly browser identifiers, server-verified Turnstile and a secret-authenticated Cloudflare proxy protect intake. Firebase receives the client IP only through that authenticated proxy. Concurrent Firestore transactions enforce three applications per account and recognised browser per UTC calendar month, and one application per role/account/month. Clearing cookies can reset the browser identifier; account checks remain.

PDF-only uploads are capped at 5 MB, with bounded request bodies, header checks and conservative rejection of embedded scripts/files. These checks are **not malware scanning**. All files stay quarantined. Add malware scanning/CDR before introducing any future authorised résumé access. Submitted links are never fetched or executed. No application bodies, résumés or credentials are logged by this code; do not enable request-body capture in hosting observability.

A scheduled backend job deletes expired documents and their files after 180 days, and incomplete submissions after one day. Configure infrastructure backups/soft-delete retention separately before launch. No client draft persistence, email forwarding or reviewer interface.

## Tests and preview

`npm test` runs validation, cookie, fail-closed and storage-metadata checks. For real transaction tests, run a local Firestore emulator with firestore.rules and FIRESTORE_EMULATOR_HOST=127.0.0.1:8793; the test only uses project demo-careers-private. It checks concurrent quota enforcement, duplicate roles, month rollover, cleanup and denial of unauthenticated reads.

The localhost application preview never submits data. All application storage is now implemented for Firebase; Cloudflare only serves pages and forwards requests. The former D1/R2 implementation has been removed.

## Production release — November 30, 2026

Careers pages and application form are live. Firestore database: careers-private (europe-west2). Firebase Storage bucket: stocker-fcda2-careers-private. Functions: careersIntake and careersRetention (us-central1), runtime careers-intake@stocker-fcda2.iam.gserviceaccount.com. The runtime has conditional access to the private database, bucket-only object access and the three named secrets. Deny-all client rules were deployed to the dedicated database/bucket, leaving app rules unchanged.

Live configuration checks read both private resources successfully; public Firestore/bucket access and direct unauthenticated function calls were denied. The website proxy is enabled. Full form submission with a human-completed bot check has not been exercised in production; local emulator tests covered concurrent transactions, quota limits, duplicate roles and retention.
