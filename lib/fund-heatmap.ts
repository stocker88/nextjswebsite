import type {TrackerDetail} from './investor-tracker';
import {HeatStock,PERIOD_OPTIONS} from './market-heatmap';
export type FundPositionType='stocks'|'options'|'calls'|'puts';
export type FundHeatmap={id:string;name:string;period:string;weights:Record<string,number>;positionType?:FundPositionType;source?:TrackerDetail};
const symbolKey=(value:string)=>value.trim().toUpperCase().replace(/\./g,'-');
export function fundHeatmap(detail:TrackerDetail,positionType:FundPositionType='stocks'):FundHeatmap{
 const latest=[...(detail.history||[])].sort((a,b)=>b.period.localeCompare(a.period))[0];
 const weights:Record<string,number>={};
 for(const row of latest?.rows||detail.rows||[]){
  const type=row.securityType||'',call=/\bcall\b/i.test(type),put=/\bput\b/i.test(type);
  if(!/^[A-Z][A-Z0-9.-]{0,14}$/.test(row.symbol||'')||!Number.isFinite(row.value)||row.value<=0||/bond|warrant/i.test(type))continue;
  if(positionType==='stocks'?/option|put|call/i.test(type):positionType==='calls'?!call:positionType==='puts'?!put:!(call||put))continue;
  const symbol=symbolKey(row.symbol);weights[symbol]=(weights[symbol]||0)+row.value;
 }
 if(!Object.keys(weights).length)throw Error('No disclosed '+positionType+' with reported values in this filing.');
 return {id:detail.id,name:detail.name+' · '+positionType[0].toUpperCase()+positionType.slice(1),period:latest?.period||'Date unavailable',weights,positionType,source:detail};
}
export function fundPosition(fund:FundHeatmap,positionType:FundPositionType):FundHeatmap{
 if(!fund.source)return fund;
 try{return fundHeatmap(fund.source,positionType)}catch{return {...fund,name:fund.source.name+' · '+positionType,weights:{},positionType}}
}
export function fundHeatmapRows(fund:FundHeatmap,quotes:HeatStock[]):HeatStock[]{
 const lookup=new Map<string,HeatStock>();
 for(const row of quotes){
  const key=symbolKey(row.symbol),old=lookup.get(key);
  // Prefer the newest session, then usable performance over an empty placeholder.
  const score=(r:HeatStock)=>Object.values(r.changes||{}).filter(Number.isFinite).length;
  if(!old||(row.asOf||'')>(old.asOf||'')||(row.asOf===old.asOf&&(score(row)>score(old)||(score(row)===score(old)&&(row.quoteAsOf||'')>(old.quoteAsOf||'')))))lookup.set(key,row);
 }
 return Object.entries(fund.weights).map(([symbol,weight])=>{
  const quote=lookup.get(symbol);
  return quote?{...quote,weight}:{symbol,weight,name:symbol,sector:'Other',industry:'Uncovered holdings',marketCap:0,price:0,asOf:'',sourceUpdatedAt:null,changes:Object.fromEntries(PERIOD_OPTIONS.map(p=>[p.value,null])) as HeatStock['changes']};
 }).sort((a,b)=>b.weight-a.weight);
}
