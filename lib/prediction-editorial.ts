// Actual editorial revision, not the quote date or the time of a routine build.
// Preserve this timestamp until the prediction copy is substantively revised.
// Original publication times are unknown; do not invent datePublished.
export const predictionEditorialModified = '2026-12-11T09:34:11Z';
export const predictionEditorialLabel = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Paris', month: 'long', day: 'numeric', year: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
}).format(new Date(predictionEditorialModified));
