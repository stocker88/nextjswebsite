import type {TrackerDetail} from './investor-tracker';
import {HeatStock,PERIOD_OPTIONS} from './market-heatmap';
export type FundHeatmap={id:string;name:string;period:string;weights:Record<string,number>};
const symbolKey=(value:string)=>value.trim().toUpperCase().replace(/\./g,'-');
export function fundHeatmap(detail:TrackerDetail):FundHeatmap{
 const latest=[...(detail.history||[])].sort((a,b)=>b.period.localeCompare(a.period))[0];
 const weights:Record<string,number>={};
 for(const row of latest?.rows||detail.rows||[]){
  if(!row.symbol||!Number.isFinite(row.value)||row.value<=0||/option|put|call|bond|warrant/i.test(row.securityType||''))continue;
  const symbol=symbolKey(row.symbol);weights[symbol]=(weights[symbol]||0)+row.value;
 }
 if(!Object.keys(weights).length)throw Error('No disclosed equity holdings available');
 return {id:detail.id,name:detail.name,period:latest?.period||'Date unavailable',weights};
}
export function fundHeatmapRows(fund:FundHeatmap,quotes:HeatStock[]):HeatStock[]{
 const lookup=new Map<string,HeatStock>();
 for(const row of quotes)if(!lookup.has(symbolKey(row.symbol)))lookup.set(symbolKey(row.symbol),row);
 return Object.entries(fund.weights).map(([symbol,weight])=>{
  const quote=lookup.get(symbol);
  return quote?{...quote,weight}:{symbol,weight,name:symbol,sector:'Other',industry:'Uncovered holdings',marketCap:0,price:0,asOf:'',sourceUpdatedAt:null,changes:Object.fromEntries(PERIOD_OPTIONS.map(p=>[p.value,null])) as HeatStock['changes']};
 }).sort((a,b)=>b.weight-a.weight);
}
