import type {Detail} from './earnings';
import {predictionName, predictionStocks} from './stock-predictions';
import {predictionContext, projection, roundedPrice, readableDate} from './prediction-periods';

type Stock = typeof predictionStocks[number];

// Editorial questions, not claims that future catalysts will occur.
// Each selector has a distinct investment question; never reuse a year paragraph.
export function predictionHorizonCopy(stock:Stock, detail:Detail|null, period:string, today:string) {
 const name=predictionName(stock);
 const model=projection(detail,period,today);
 const year=/^20\d\d$/.test(period);
 const label=year?period:({today:'today',tomorrow:'the next trading session','next-week':'next week','next-month':'next month'} as Record<string,string>)[period]||period;
 const target=model?.values[2];
 const valid=target!==undefined&&Number.isFinite(target)&&target>0;
 const introduction=valid
  ? `The upper illustration for ${name} is ${roundedPrice(target)} ${year?'by':'over'} ${!year&&label.startsWith('next ')?'the ':''}${label}. This is a model scenario, not a forecast or a guaranteed return. Compare its assumptions with earnings, valuation and the lower scenarios.`
  : `Explore ${name} (${stock.ticker}) price predictions for ${label}, analyst price targets, event catalysts and earnings research.`;
 const context=predictionContext(stock,detail);
 const driver=stock.drivers[0]||'revenue growth and demand';
 const horizon:Record<string,string>={
  today:`For ${name} today, the focus is how new information changes expectations already reflected in the share price. Review available company updates and the wider market before interpreting a move; a single trading session does not establish a change in long-term business value. No intraday price target is calculated here.`,
  tomorrow:`For ${name}'s next trading session, overnight news and the opening reaction matter more than several years of projected growth. Check any confirmed earnings or company announcements, then compare the reaction with trading volume and the wider market. An opening gap can take the price outside the modeled range.`,
  'next-week':`For ${name} next week, the key question is whether upcoming company news or economic releases change near-term expectations. Compare any confirmed events with recent price swings and volume; attention to ${driver.toLowerCase()} provides business context but does not predict the direction of the next few sessions.`,
  'next-month':`For ${name} next month, assess whether new earnings information, guidance or sector developments could lead investors to revise their outlook. The longer window allows several news events to interact, so a sustained change in expectations matters more than a one-day reaction. Check ${driver.toLowerCase()} alongside changes in valuation.`,
  '2026':`For ${name} through the end of 2026, focus on the remaining reporting dates and changes to expectations for the following year. A year-end price move can reflect interest rates and market positioning as well as company performance; do not assume several years of business growth can be delivered in the remaining weeks.`,
  '2027':`For ${name} in 2027, the valuation question is whether the next annual earnings cycle supports expectations for ${driver.toLowerCase()}. Compare revenue with margins and per-share earnings: higher sales need not translate into a higher share price if costs or the share count rise faster.`,
  '2028':`By 2028, ${name}'s outlook depends on whether investment produces repeatable growth rather than a single strong reporting period. Assess how ${driver.toLowerCase()} translates into operating profit, and whether expansion can be funded without eroding existing shareholders' share of that profit.`,
  '2029':`For ${name} in 2029, test whether margins can hold as the business moves through changing demand and competition. A valuation based on unusually strong conditions may be difficult to sustain; compare per-share earnings across stronger and weaker periods rather than extending one peak year. ${context.check}`,
  '2030':`By 2030, ${name}'s valuation depends on turning several years of growth into durable cash generation. Examine whether ${driver.toLowerCase()} can support returns after investment and financing costs, and what earnings multiple investors would need to pay for the illustrated price. Faster growth alone does not establish that multiple.`,
  '2035':`By 2035, ${name}'s valuation requires a longer test of business durability: maintaining demand, defending profitability and funding replacement investment through multiple cycles. ${context.down} Small differences in annual per-share growth compound over this horizon, making the eventual price especially sensitive to both growth and the valuation investors assign.`,
 };
 let paragraph=horizon[period]||`For ${name} in ${label}, assess the durability of per-share earnings and the valuation paid for them. ${context.check}`;
 // CoreWeave risk context: issuer FY2025 annual report and Q3 2026 10-Q,
 // https://s205.q4cdn.com/133937190/files/doc_financials/2026/q3/CoreWeave-Inc-10-Q-Q3-2026.pdf
 const crwv:Record<string,string>={
  '2027':`For CoreWeave in 2027, the key valuation test is converting customer commitments into revenue while bringing computing capacity into service. Review delivery progress, customer concentration and financing costs: signed demand supports the opportunity, but the cash needed to serve it also affects shareholder value.`,
  '2028':`By 2028, CoreWeave's valuation would depend increasingly on whether expanded computing capacity earns attractive returns. Higher utilization could spread operating costs over more revenue, while power costs, interest expense and additional funding needs could limit the benefit to shareholders.`,
  '2029':`For CoreWeave in 2029, assess whether growth is broadening the customer base and producing more dependable operating cash flow. Reliance on a small number of customers can leave earnings sensitive to changes in their spending; a stronger valuation would need more than a larger amount of installed computing capacity.`,
  '2030':`By 2030, CoreWeave's valuation would depend on converting expanded AI computing capacity into sustained revenue and cash flow. Key questions include utilization, customer concentration and whether operating returns cover financing and infrastructure costs. A larger business would not automatically justify a higher valuation if growth still requires substantial new capital.`,
  '2035':`By 2035, CoreWeave's valuation would depend on renewing customer demand as older computing equipment needs replacement. The longer-term question is whether cash generated from AI services can fund new hardware and defend margins against competing providers. Technology changes, refinancing needs and share dilution could materially alter the value retained by each shareholder.`,
 };
 if(stock.ticker==='CRWV'&&crwv[period])paragraph=crwv[period];
 if(model&&valid){
  if(model.long)paragraph+=` The ${roundedPrice(target!)} illustration assumes ${model.growthRates[2].toFixed(1)}% annual per-share earnings growth and ${model.valuationRates[2].toFixed(1)}% annual change in the valuation multiple through ${readableDate(model.end)}; these are model inputs, not company guidance.`;
  else paragraph+=` The ${roundedPrice(target!)} upper scenario runs through ${readableDate(model.end)} and uses recent price volatility, not an analyst forecast; actual prices can finish outside the range.`;
 }
 return {introduction,paragraph};
}
