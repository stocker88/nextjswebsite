# Institutional Signals API

Self-service USD 100,000/month Stripe subscription. No customer has been charged during setup.

## Sources and storage

Firestore write triggers project protected published research into `adminSignalSources/institutionalApiV1/events`. This namespace is denied to all Firestore clients by the current deployed rules. Do not move billing records, key hashes or feed events into a new collection without equivalent rules.

Only approved fields are projected; community content, draft signals and option-results reports are excluded. Ultra options use a separate protected source. CloudEvent IDs deduplicate retries. Sequence numbers represent capture order, not source publication order. Capture is gated by `enabled: true` on the root document. There is no historical backfill.

## Authentication

### Current-signal endpoint rollout

The local `/v1/signals` implementation reads `adminSignalSources/institutionalApiV1/signals`, populated atomically alongside events by the capture functions. It retains deletion tombstones and rejects older timestamp updates to current state. Billing, key revocation, rate limits, category allowlisting and subscription sequence floors remain enforced. It does not trust raw community records.

Deploy the API handler and all enabled capture functions together after verifying that deployed Firestore rules deny client access to the new nested `signals` collection. Existing event receipts intentionally are not replayed; current state starts accumulating on new source changes. A historical backfill needs a separately reviewed migration and must not emit new-publication alerts. This is current-state pagination, not a stable snapshot: consumers deduplicate IDs and use the event stream for removals.

Admin adapters now consume `publishers/{id}` under the protected root. Production `createPost` and `createComment` are patched from their deployed archives, not the dirty local backend. `publisher.js` is the shared allowlist/field projection copied into those functions. Rumor writes are restricted to signal admins/server SDKs; the mirror ignores events at or before `rumorTrustedAfter`. Previously stored rumors are not automatically trusted or backfilled.

The REST endpoint requires a random 256-bit bearer key, stored as SHA-256 only. Keys are limited to three per authenticated account and 120 requests/minute each. Firebase callable account actions require Firebase authentication and are rate limited. Checkout requires verified email and explicit versioned terms consent. The amount and Stripe price are server constants.

Access is checked against the exact paid active Stripe subscription, correct customer and user metadata. Verification fails closed. Revoked keys and unpaid accounts are rejected. Stripe secret values never belong in source control or deployment logs.

## Local validation

`node --test services/institutional-api/test/*.test.js`

`node scripts/partial/institutional.cjs` builds just the institutional page and its assets. The manual institutional-page workflow is isolated from other website pages.

## Production prerequisites

The user approved production deployment including the runtime's scoped Stripe secret access and public HTTPS invocation. Public invocation does not bypass application authentication. Do not enable checkout until backend deployment, live unauthorized-request checks and isolated paid-access lifecycle tests and an unpaid live Checkout validation have passed. A real $100,000 charge is not a test.

The restricted extension key must support Checkout, customer creation, subscription reads and billing portal sessions; renewal cancellation is handled in the hosted portal. Do not silently substitute a broader live credential if it lacks a required permission.

Cloudflare routes for the dedicated worker: `www.stockstobuynow.ai/institutional-api*`, `www.stockstobuynow.ai/_institutional-assets/*`, `www.stockstobuynow.ai/sitemaps/institutional-api.xml*`. The wildcard permits Stripe return query strings. No unrelated page rebuild is required.

Raw community records remain rejected. Source edit/delete triggers withdraw previously verified copies; they never promote new raw content. Admin creation and visible replies create protected copies. Private replies do not.

## Category delivery (v1.1)

`feeds.js` is the taxonomy and projection boundary. Protected sources: `stocksToBuyAnalyst`, `ultra`, `adminSignalSources/earningsPrediction/snapshots/lastGood`, `optionsActivity/intelligence`, and `adminMarketRecaps/smartMoney/articles/{id}`. Verified against deployed Firestore rules on November 29, 2026. The earnings adapter deliberately reads the protected last-good publication, not the client-writable `aiEarnings` serving copy.

The rumor protection migration excludes `rumors` from the generic client write rule, preserves authenticated reads and permits writes only for signal admins/backend SDKs. `adminSignalSources` remains server-only. Market Trends is a secondary category on verified admin records containing the whole word market; rumor threads use rumor/rumour keywords. Separate long-option contract and Pre Earnings adapters remain pending.

Eleven event categories are connected. This scoped rollout populates current snapshots only for the four new publisher categories. Existing stock/Ultra/smart-money/earnings/unusual capture deployments are unchanged pending separate approval; their event feeds continue. Updated capture code uses at most 150 events plus 150 current records and one receipt/root update per transaction. No historical backfill or fabricated signals.

Queries support `categories`, `symbols`, `group`; omitted filters receive all connected categories. The server scans up to 500 ordered events and advances the cursor across nonmatches, avoiding combinatorial indexes and stalled filtered cursors. Category/ticker routing includes before-and-after labels to deliver reclassifications to previous subscribers. Catalog access is authenticated and billing-checked like events. Legacy untyped events are stock research for filtering. Rate limits are unchanged.

Run `node --test services/institutional-api/test/*.test.js`. Keep runtime catalog, `data/institutional-categories.json` and the downloadable categories JSON synchronized; tests enforce this. The isolated website build publishes just the API page and its docs. Targeted backend deployment names are passed as arguments to `scripts/deploy.py`.
