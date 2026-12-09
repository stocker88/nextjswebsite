# Targeted news publication and discovery

The mover-news workflow publishes only `/news/`, `/catalysts/`, their dedicated
assets, `/sitemap.xml`, `/sitemaps/en-1.xml` and `/news-sitemap.xml`. It does not
enable or invoke the full-site workflow and does not rebuild predictions,
company tools, translations or the homepage.

An exact content/rendering fingerprint reuses the news HTML/assets when inputs
are unchanged. Sitemaps are regenerated even on that cache hit, so the 48-hour
Google News window still expires correctly. A content or rendering change
currently rebuilds the news/catalyst section, not the entire website; this is
not a promise of single-article rendering. Missing cache safely rebuilds that
section. No partial/fallback cache keys can serve mismatched article HTML.

Existing publisher dispatches still work. An hourly scheduled run reconciles
published movers, recaps and earnings previews from their public feeds, so a
missed dispatch does not leave those sections permanently stale. Only already
published feed records are mirrored; no app post, approval or alert is created.

All article HTML must exist before sitemap generation. The English sitemap
merges those routes into the live sitemap, preserving unrelated entries and
the complete sitemap index. Google News contains only the last 48 hours with
original publication dates; older articles remain in the ordinary sitemap.
Live current insider-news entries are retained. Capacity or feed errors fail
before deployment rather than replacing discovery with a partial list.

The isolated asset service deploys first; the existing guarded overlay installer
preserves other worker modules and routes. After live article/sitemap checks,
the workflow submits the index, English sitemap and Google News sitemap to
Search Console. Submission is not confirmation that Google indexed a URL.
The three sitemap endpoints have explicit narrow Cloudflare routes to this
asset service; the legacy legal wrapper no longer claims the sitemap index.
The existing legal sitemap stays in the preserved index and its own route is
unchanged. Route changes are backed up and unrelated routes checked unchanged.

The shared `pages` concurrency group serializes cooperating publishers. Keep
the main workflow disabled unless a separate full-site release is intended.
Tests: `node scripts/partial/news-sitemaps-check.cjs`. Release verification:
`node scripts/partial/news-live-check.cjs` (reads the synchronized local feeds).

December 9 landing-page freshness fix: the hourly mover-news export also refreshes
`/stock-market-news/` and its numbered listing pages from `researchPreviews`.
Individual research articles and authenticated notification links keep their
existing reader route. `route-feed-pages.cjs` installs only the narrow listing,
catalyst and Results routes after assets are uploaded. This prevents legacy
website HTML from winning over the independently refreshed publisher. It backs
up route configuration, rejects unexpected owners and verifies unrelated routes
remain unchanged. Live checks verify the landing pages as well as articles.
The Results workflow reconciles its own route group each run.

Publication completion now checks every exported mover and briefing for a link
in its corresponding landing page, both before deployment and on the live site.
The local publisher's shared `mover-research/website_build.py` queues one follow-up
when an export is running, since that export may already have read the feeds.
Queued follow-ups are deduplicated. Earnings previews use that isolated dispatcher
as well. The hourly job remains a recovery path for a failed dispatch.

Profile checks must not replace these pages with a loading screen. The shared
account provider keeps ProfileOnboardingGate mounted while authentication restores;
the gate renders existing content during verification, reuses its UID-scoped cache,
and offers a nonblocking retry on connection failure. Confirmed incomplete profiles
still use onboarding; server membership and device checks are unchanged.
