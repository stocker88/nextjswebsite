# Stocks to Buy Now Research — institutional API

## Access and delivery

Subscribe at https://www.stockstobuynow.ai/institutional-api/ and generate a key after payment is verified. Send `Authorization: Bearer YOUR_API_KEY` from your server. Never embed keys in frontend code. All connected categories are included in the institutional plan; “primary” and “supporting” are research groups, not separate Stripe prices.

Base URL: `https://us-central1-stocker-fcda2.cloudfunctions.net/institutionalSignalsApi`

- `GET /v1/catalog`: authenticated category names, connection status and descriptions.
- `GET /v1/events`: new publications, updates and removals in capture order.
- REST polling is available. Webhooks, SSE and WebSockets are not implemented.
- Poll every five seconds when caught up; drain pages immediately when `has_more` is true.
- Current limit: 120 requests/minute per key; three active keys per account. No daily quota is configured.

## Categories

| Query category | App section | Group | Connection |
|---|---|---|---|
| `stock_research` | Stocks & Options — stock research | primary | Connected |
| `ultra_option` | Ultra Options | primary | Connected |
| `earnings_prediction` | Earnings | supporting | Connected |
| `unusual_options` | Unusual Volume — options | supporting | Connected |
| `insider_activity` | Insiders — insider transactions | supporting | Connected |
| `fund_activity` | Insiders — fund holdings | supporting | Connected |
| `politician_activity` | Insiders — politician disclosures | supporting | Connected |
| `long_option` | Separate long-option contracts | primary | Pending verified publisher |
| `admin_stock` | Admin Insights/Trades — stocks | primary | Pending verified publisher |
| `admin_option` | Admin Insights/Trades — options | primary | Pending verified publisher |
| `rumor` | Rumors | supporting | Pending protected publisher |
| `market_prediction` | Market Trends | supporting | Pending adapter |
| `pre_earnings` | Pre Earnings countdown | supporting | Pending adapter |

A stock research idea does not automatically become an option contract. Admin community posts/replies are not mixed into the stock research feed. A pending category returns HTTP 400 when explicitly requested; it is not silently treated as an empty connected feed. “All” means all connected categories.

## Independent queries

Use the same bearer authorization header for every request:

```text
/v1/events                                            all connected categories
/v1/events?categories=stock_research                    stock research only
/v1/events?categories=ultra_option                      Ultra options only
/v1/events?categories=earnings_prediction               earnings predictions only
/v1/events?categories=unusual_options                   unusual option candidates only
/v1/events?categories=insider_activity                  insiders only
/v1/events?categories=fund_activity                     funds only
/v1/events?categories=politician_activity               politician disclosures only
/v1/events?categories=stock_research,ultra_option         two categories (OR)
/v1/events?group=primary                                connected primary feeds
/v1/events?group=supporting                             connected supporting feeds
/v1/events?categories=ultra_option&symbols=MU,NVDA        chosen categories AND tickers
/v1/events?symbols=MU&after=123&limit=100                 resume a ticker-specific feed
```

Comma-separated category values are ORed; ticker values are ORed. Categories, group and symbols are ANDed with one another. Symbols are case-insensitive, limited to 25. Unknown/pending categories and malformed filters return 400. The page size is 1–100.

## Cursor and recovery

Response: `{ "data": [...], "next_cursor": "123", "has_more": false }`.

The first request omits `after`. Persist `next_cursor` only after successfully storing all returned events. Use a separate cursor for every distinct category/ticker/group selection. Reusing an all-feed cursor for a newly selected category skips that category's earlier events. To replay your available feed, omit `after` and deduplicate stored event IDs.

A request scans at most 500 events and returns up to `limit` matches. Therefore an empty filtered page may still have `has_more: true`; keep paging. Always save the returned cursor even on an empty page. `has_more: false` means caught up at that moment, not that the feed has ended.

This is an event feed, not a full list of all existing app records. It captures subsequent changes after each adapter is connected. No historical backfill is performed. Your subscription's starting cursor limits replay. A first request can legitimately return an empty array. For a materialized list, upsert your own database by `signal.id`, apply updates and remove records on `signal.removed`. Preserve event IDs to deduplicate retries; compare `occurred_at` for out-of-order source updates.

## Event fields

- `schema_version`: `"1"`; fields added in this release are additive.
- `id`: stable event identifier for deduplication.
- `cursor`: ordered feed position; pass as `after` next time.
- `type`: `signal.created`, `signal.updated`, `signal.removed`.
- `occurred_at`: source change time; `captured_at`: time captured by this API.
- `categories`, `symbols`: routing values, including previous values on a reclassification so old filter subscribers receive the change.
- `signal.id`: stable identity of the research item.
- `signal.category`, `signal.group`: the research taxonomy above.
- `signal.asset_class`, `signal.symbols`, `signal.title`, `signal.research`, `signal.published_at`: shared fields. Missing source values remain null.

Older captured stock events may omit category/group; treat those legacy records as `stock_research` / `primary`. Server filters do this automatically. On removal, `signal` contains identity, category, group, asset class and symbols rather than the withdrawn content.

## Category-specific data

**Stock research:** `company_name`, `direction`, `reference_price`, `target_price`, `risk_rating`, `review_at`, `option_legs`. Direction, price targets and contracts are never invented from prose. `risk_rating` preserves the app's saved numeric rating; it is not a probability of profit.

**Ultra options:** `option_legs` contains the underlying symbol, `type` (call/put), `strike`, `expiry` and per-share `premium`. `reference_price` is the saved underlying entry price. `premium_status: pending` means the contract premium is null until supplied. `calendar_event` may identify a market or earnings catalyst. Updates include revisions to these fields; private author identities, device data and engagement are excluded.

**Earnings predictions:** one item per ticker with `estimated_eps_surprise_pct` and `model_version`. The number estimates earnings surprise, not stock-price appreciation or a probability. Changes to the protected published earnings table create ticker-specific revisions. A ticker removed from that table produces a removal event.

**Unusual options:** one item per qualifying contract. `contract` includes call type, strike, expiry, volume, `oi` (open interest), `volOi` (volume/open interest), relative volume, estimated traded premium, score and source time when present. `partial` identifies incomplete source coverage. The current screener covers qualifying calls with 30–120 days to expiry; it does not establish buyer identity or confirmed opening trades. Removal means the contract left the current screen, not a sell instruction.

**Insider, fund and politician activity:** published research with `disclosures` and `sources`. Each disclosure can include the public filer, action, shares, value, event date, filing date and original source link. These are reported filings, not immediate execution notifications. Missing values remain absent rather than inferred. Multi-category daily recaps are excluded from these category-specific signals.

## Python

Download `poll_signals.py`. Set `STBN_API_KEY` securely; optionally set `STBN_CATEGORIES`, `STBN_SYMBOLS`, `STBN_GROUP` and `STBN_ACCOUNT` before running it. The example stores a different cursor file for each selection/account name. Replace its print function with durable database storage and event-ID deduplication before triggering downstream actions.

## Errors

- 400: invalid filter, cursor, limit, or an explicitly requested category is not connected.
- 401: invalid, missing or revoked key.
- 403: no qualifying paid institutional subscription.
- 429: rate limit; honor `Retry-After`.
- 503: temporary service/billing verification failure; retry with backoff.
