import type {Detail} from './earnings';
// Extend adjusted history only when the shared dates confirm the same price basis.
export function refreshPredictionPrices(detail:Detail,points:[string,number][],today:string):Detail{
 const usable=points.filter(([date,close])=>date<=today&&Number.isFinite(close)&&close>0).sort((a,b)=>a[0].localeCompare(b[0]));
 const last=usable.at(-1);if(!last||!detail.priceDate||last[0]<=detail.priceDate)return detail;
 const previous=new Map(detail.prices.map(p=>[p.date,p.close]));
 const overlap=usable.filter(([date])=>previous.has(date));
 if(overlap.length<5||overlap.some(([date,close])=>Math.abs(close/previous.get(date)!-1)>0.001))return detail;
 const merged=new Map(detail.prices.map(p=>[p.date,p]));
 for(const [date,close] of usable)if(date>detail.priceDate)merged.set(date,{date,close,volume:null});
 // Ratio/financial provenance remains unchanged. Do not relabel old indicators.
 return {...detail,price:last[1],priceDate:last[0],prices:Array.from(merged.values()).sort((a,b)=>a.date.localeCompare(b.date)),oneYear:null,technical:{sma50:null,sma200:null,rsi14:null,support:null,resistance:null,low52:null,high52:null,relativeVolume:null,oneYear:null}};
}
