# Institutional Signals API

Self-service USD 100,000/month Stripe subscription. No customer has been charged during setup.

## Sources and storage

The stock Firestore write trigger projects protected published stock research into `adminSignalSources/institutionalApiV1/events`. This namespace is denied to all Firestore clients by the current deployed rules. Do not move billing records, key hashes or feed events into a new collection without equivalent rules.

Only approved fields are projected; community content, all options posts, draft signals and option-results reports are excluded. CloudEvent IDs deduplicate retries. Sequence numbers represent capture order, not source publication order. Capture is gated by `enabled: true` on the root document. There is no historical backfill.

## Authentication

The REST endpoint requires a random 256-bit bearer key, stored as SHA-256 only. Keys are limited to three per authenticated account and 120 requests/minute each. Firebase callable account actions require Firebase authentication and are rate limited. Checkout requires verified email and explicit versioned terms consent. The amount and Stripe price are server constants.

Access is checked against the exact paid active Stripe subscription, correct customer and user metadata. Verification fails closed. Revoked keys and unpaid accounts are rejected. Stripe secret values never belong in source control or deployment logs.

## Local validation

`node --test services/institutional-api/test/*.test.js`

`node scripts/partial/institutional.cjs` builds just the institutional page and its assets. The manual institutional-page workflow is isolated from other website pages.

## Production prerequisites

The user approved production deployment including the runtime's scoped Stripe secret access and public HTTPS invocation. Public invocation does not bypass application authentication. Do not enable checkout until backend deployment, live unauthorized-request checks and isolated paid-access lifecycle tests and an unpaid live Checkout validation have passed. A real $100,000 charge is not a test.

The restricted extension key must support Checkout, customer creation, subscription reads and billing portal sessions; renewal cancellation is handled in the hosted portal. Do not silently substitute a broader live credential if it lacks a required permission.

Cloudflare routes for the dedicated worker: `www.stockstobuynow.ai/institutional-api*`, `www.stockstobuynow.ai/_institutional-assets/*`, `www.stockstobuynow.ai/sitemaps/institutional-api.xml*`. The wildcard permits Stripe return query strings. No unrelated page rebuild is required.

Community-post capture functions are deployed but deliberately reject all records: live client rules permit untrusted author-field writes. Do not enable options delivery until the source has equivalent publisher protection.
