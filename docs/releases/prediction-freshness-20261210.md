# Prediction freshness

Prediction HTML was built independently of the recent article feeds, and IWV statements requested annual reports only. Refreshes now include public market/mover research and company research, merge newer statements independently of quote dates, and preserve separate annual and quarterly series.

English prediction deployment runs daily at 05:35 UTC. The shared IWV refresh runs bounded batches with persistent state; existing full-site jobs continue rotating through the same cache. The daily prediction build restores that cache before publishing. Browser research and financial updates retain existing content during fetches and failures. The sitemap lastmod comes from actual research/financial/price timestamps, and the existing Search Console sitemap submission runs after deployment. Submission does not guarantee a crawl or indexing.

Backend: only iwvResearchSnapshot was deployed. Version 2 adds quarterlyFinancials and checks the financial source daily, retaining existing annual fields and publication/lease guards. CRWV live verification returned September 30, 2026 quarterly revenue of $3.661 billion; the annual series still ends December 31, 2025.
