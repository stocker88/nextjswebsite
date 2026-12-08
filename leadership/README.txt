Leadership publication source

Deploy only production/wrangler.jsonc. Do not run a broad website build.

Build: EDITION_DATE=YYYY-MM-DD python3 production_build.py
Validation: verify_build.py requires beautifulsoup4; live verification is verify_live.py. Adapt expected counts/date for subsequent editions.

Data: people.json contains reviewed identities and licensed Wikipedia source extracts with URLs and revision IDs. Biography and company text copied or adapted from Wikipedia is CC BY-SA 4.0, with attribution on each published page. Portraits retain separate Commons licences; only approved licences are displayed. Other text and estimates cite their sources. Do not reuse ambiguous automated search results without identity validation.

Previous editions are retained in production/public. Refresh source data before changing the edition date; a date change alone is not a data update. Keep old ranking reports and dated profile snapshots.

Google Search Console has accepted /ceo/sitemap.xml with 605 discovered pages. Subsequent updates can be submitted through the existing signed-in Search Console account. The isolated branch is not eligible for the github-pages environment, so its attempted workflow submission was replaced with the authorized UI submission. Do not weaken that restriction.

December 8 portrait/header update: run node leadership/export-header.cjs from the repository root before rebuilding. It exports the shared SiteMenu navigation and CSS; static adapter lives in site_header.py and header.js. Portraits are cached with attribution in portrait-assets.json; refresh-portraits.py validates and resizes approved images. Preserve 3M official portrait attribution. Reported ages carry original source dates; year-only birthdays produce an age range. Never relabel old net worth values as current. update-display-data.py is a reviewed one-off December 8 refresh, not a generic job.
