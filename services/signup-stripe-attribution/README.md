# Signup customer descriptions

Two private Firestore triggers coordinate existing attribution records with the Stripe extension's customers/{uid}. The website saves origin and optional approximate country at authenticated signup, before checkout. Missing attribution produces an explicit unknown origin, which is enriched when details arrive; country-only changes also trigger synchronization. Neither creation order loses the source; Stripe metadata must match the Firebase UID before updating. Retries are idempotent and existing notes are preserved. No payment, email or membership mutations occur.

Deploy entrypoints syncSignupStripeAttribution (accountAcquisition/{uid}) and syncCreatedStripeAttribution (customers/{uid}) with Node 22, 256 MB, 60s timeout, maxInstances 3 and event retries. STRIPE_API_KEY is an environment alias for the existing firestore-stripe-payments-STRIPE_API_KEY Secret Manager secret. No secret values belong in this directory.

Test: node --test services/signup-stripe-attribution/core.test.cjs
