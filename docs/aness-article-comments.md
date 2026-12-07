# Aness commentary on published research

The mover-news asset Worker server-renders `articleComments` from Firebase on individual news/briefing/catalyst pages. The dedicated daily-market Worker uses the same renderer for each morning/closing post. The endpoint authorizes the public article mirror and its ready app post, then reads only Aness's normal-thread, top-level, non-AI text comments. Personal replies, other accounts, hidden/deleted comments and private/unpublished posts are excluded. No raw comment objects or attached private post snapshots are exported.

Aness's support account is pinned by immutable UID in `functions/src/news/articleCommentsCore.js`; display names are not authorization. Comments remain attributed commentary, not modifications to the AI recap. Changes and deletions are read afresh; API caching is 30 seconds and rendered pages cache for 60 seconds. No app writes, alert, recurring job or full-site build is needed for comment updates. A temporarily unavailable API omits commentary rather than retaining an old copy.

Check: `node --test worker/article-comments.test.mjs`. The isolated mover-news deployment includes the Worker automatically through `wrangler.mover-news.jsonc` and leaves other pages/assets unchanged.
