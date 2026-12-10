import type {Snapshot} from './stock-research';
export function readableResearchDate(value:string,locale='en-US'){
 const day=value?.slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))return value;
 const date=new Date(day+'T12:00:00Z');return Number.isFinite(date.getTime())?new Intl.DateTimeFormat(locale,{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date):value;
}
// Select financial history and prices independently: a new quote must not hide a newer report.
export function mergeResearchSnapshots(...values:(Snapshot|null|undefined)[]):Snapshot|null{
 const items=values.filter((s):s is Snapshot=>!!s);if(!items.length)return null;
 const newest=[...items].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''))[0];
 const rows=(key:'financials'|'quarterlyFinancials')=>Array.from(new Map([...items].sort((a,b)=>(a.updatedAt||'').localeCompare(b.updatedAt||'')).flatMap(s=>s[key]||[]).map(r=>[r.date,r])).values()).sort((a,b)=>a.date.localeCompare(b.date));
 const detail=items.map(s=>s.detail).filter(Boolean).sort((a,b)=>(b!.priceDate||'').localeCompare(a!.priceDate||'')||(b!.updatedAt||'').localeCompare(a!.updatedAt||''))[0]||null;
 return {...newest,detail,financials:rows('financials'),quarterlyFinancials:rows('quarterlyFinancials'),peers:items.find(s=>s.peers?.length)?.peers||[]};
}
