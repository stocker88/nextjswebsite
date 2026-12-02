# Stripe website origin

Customer attribution is written before the Stripe Checkout redirect, including abandoned/unpaid checkout attempts. No payment is submitted by this feature.

The browser retains an entry page across signup and updates it when a user clicks from a content page into the account or membership flow. Query strings and fragments are excluded. The backend falls back to the existing accountAcquisition first-touch path. Existing customer origin metadata remains stable. Institutional customers use institutional-api.

Country is optional, approximate, and supplied from the browser's same-origin Cloudflare trace response. Only the two-letter location is retained; no IP address is stored. This is client-reported analytics, never identity, authorization, tax or a billing address. Unknown countries are omitted; browser language is not used. Analytics exclusion is respected by the browser.

Existing description notes are preserved. Only our previously recorded description suffix is replaced. Historical customers without recorded evidence are not bulk-backfilled.

Firebase checkout functions use separate deployed source snapshots. Apply apply-checkout-overlay.py to freshly downloaded sources for createWebsiteCheckout (websiteBillingCore.js), startWebsiteUltra (ultraWebsiteCore.js), and createDeviceCheckout (deviceCheckoutCore.js). Institutional code lives in ../institutional-api; preserve the currently deployed source when applying the corresponding customer update. Do not deploy unrelated exports from a source snapshot.

Validation: node --test services/billing-attribution/customerAttribution.test.cjs; node scripts/billing-attribution-check.cjs; existing Firebase websiteBilling, ultraWebsite and deviceCheckout tests.
