# Institutional API measurement

GA4 property uses measurement ID G-JPXMZYD5DY. Filter landing traffic to page path `/institutional-api/`; documentation and account activity have their own paths. Existing page_view collection remains the only page-view source. Report by Date in the property's reporting timezone. Use sessions and total users for visits and visitors; event count is a count of actions, not people.

Daily funnel:
- Landing sessions / total users / views (existing GA4 events).
- institutional_cta_view: pricing card at least 25% in viewport, once per component mount.
- institutional_cta_click: link to pricing card.
- institutional_auth_start / institutional_auth_success: authentication attempt and successful return.
- institutional_checkout_click: eligible Continue click.
- institutional_checkout_started: backend supplied a valid checkout destination, before navigation.
- institutional_checkout_error: failed checkout preparation, without error details or personal data.
- institutional_checkout_cancelled: cancel return, once until the next checkout attempt in this tab.
- institutional_paid_return: checkout return with a matching in-tab checkout attempt and backend-verified paid access, once per attempt.
- institutional_docs_click, institutional_code_copy, institutional_language_select, institutional_feed_select, institutional_query_copy: developer engagement.

Paid return is not a Stripe purchase ledger or a revenue event: buyers who do not return, change browser, block analytics, or pay asynchronously can be missed. Use Stripe's paid invoices for authoritative new subscriptions and revenue. No purchase value is inferred from a click or a success query parameter. No server webhook or Measurement Protocol billing integration was added.

GA4 traffic-source dimensions can segment Google organic, LinkedIn, X, direct and UTM campaigns. In Reports > Engagement > Events, select each event to see counts and users. For a daily exploration, use Date and Event name as rows and Event count / Total users as values, filtered to institutional events. Custom `detail` registration is needed before using it as an exploration dimension. This code does not create GA4 report definitions or custom dimensions.

## Owner exclusion

Open `/institutional-api/?analytics=off` on the production origin to persist `stbn.analytics.excluded=1` in that browser profile. The footer confirms exclusion. All analytics helpers in this release suppress GA and passive acquisition capture, and set GA's disable flag. Localhost and 127.0.0.1 are always excluded. Clear storage/new browser/profile means a new setting; this is not a MAC-address filter. The release is limited to institutional pages; other pre-existing page bundles gain this guard only when they are rebuilt. It does not remove historical traffic or block security, billing and application-access logs.

Enable using the footer after navigating to the clean URL without `analytics=off`. Analytics blocking must never block sign-in, checkout or key management. No email, organization name, API key, Firebase UID or Stripe URL is included in institutional event payloads.
