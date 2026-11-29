# Institutional Signals API

Self-service USD 100,000/month Stripe subscription. No customer has been charged during setup.

## Sources and storage

Firestore write triggers project protected published research into `adminSignalSources/institutionalApiV1/events`. This namespace is denied to all Firestore clients by the current deployed rules. Do not move billing records, key hashes or feed events into a new collection without equivalent rules.

Only approved fields are projected; community content, draft signals and option-results reports are excluded. Ultra options use a separate protected source. CloudEvent IDs deduplicate retries. Sequence numbers represent capture order, not source publication order. Capture is gated by `enabled: true` on the root document. There is no historical backfill.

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

## Category delivery (v1.1)

`feeds.js` is the taxonomy and projection boundary. Protected sources: `stocksToBuyAnalyst`, `ultra`, `adminSignalSources/earningsPrediction/snapshots/lastGood`, `optionsActivity/intelligence`, and `adminMarketRecaps/smartMoney/articles/{id}`. Verified against deployed Firestore rules on November 29, 2026. The earnings adapter deliberately reads the protected last-good publication, not the client-writable `aiEarnings` serving copy.

Live `rumors` rules differ from the local rules file: the deployed generic rule permits client writes. Rumors and all community/admin-post sources remain rejected. Do not enable a category based only on an author ID, content keywords or a client-editable publication flag. Admin posts/replies and long options need a trusted publisher projection; rumors need a protected publication source; Market Trends/Pre Earnings need separate adapters. This release does not change application rules or publishers.

Seven categories are connected. Each source change is projected into safe per-item events. Earnings tables and unusual-volume reports fan out to ticker/contract events, including removals. Transactions use at most 150 events plus one receipt and root update, with retry deduplication per chunk. No historical backfill or fabricated signals. Public docs describe the actual connection status.

Queries support `categories`, `symbols`, `group`; omitted filters receive all connected categories. The server scans up to 500 ordered events and advances the cursor across nonmatches, avoiding combinatorial indexes and stalled filtered cursors. Category/ticker routing includes before-and-after labels to deliver reclassifications to previous subscribers. Catalog access is authenticated and billing-checked like events. Legacy untyped events are stock research for filtering. Rate limits are unchanged.

Run `node --test services/institutional-api/test/*.test.js`. Keep runtime catalog, `data/institutional-categories.json` and the downloadable categories JSON synchronized; tests enforce this. The isolated website build publishes just the API page and its docs. Targeted backend deployment names are passed as arguments to `scripts/deploy.py`.
