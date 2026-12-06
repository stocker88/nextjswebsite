# Prediction headings and Google inspection

`components/PredictionPeriodPage.tsx` uses the same `predictionSeo` title for
the document title and visible H1. Numeric horizons retain the exact year,
including 2026, rather than adding “end of”. Each period keeps its own canonical.

Run `node scripts/prediction-heading-check.cjs` and
`node scripts/prediction-periods-check.cjs` before publication. The isolated
`predictions.yml` workflow builds only the selected language's prediction section,
refreshes source data when requested, and checks that the homepage is untouched.
It does not deploy the rest of the website. Other language services require their
own explicit deployments; changing the shared template does not redeploy them.

`prediction-inspection.yml` performs read-only Search Console URL inspection and
retrieves MU 2030's daily search performance. It uses the existing GitHub environment
credentials, discovers the accessible property, and saves inspection artifacts.
It does not request indexing or guarantee rankings. `prediction-search-console.yml`
separately resubmits the existing prediction sitemaps.

December 6, 2026 inspection: MU 2027 and 2030 were submitted and indexed with
self-selected Google canonicals. MU 2035 was discovered, not yet indexed.
MU 2030's reported average position changed from 4.11 on November 26 to 7.98 on
December 3. These are observed aggregate metrics, not proof that any particular
code change caused the ranking change. Reinspect rather than treating these
observations as permanent status.

December 6 sitemap recovery: prediction builds now refresh both company snapshots and the broader market-history cache. Future-year scenarios keep a clearly dated reference price indexable for up to 30 days; near-term views retain the 7-day limit. Missing, future-dated, expired or older prices remain excluded. This prevents annual scenario URLs disappearing solely because a build occurred more than a week after a valid reference price.
