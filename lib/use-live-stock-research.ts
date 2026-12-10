import {useEffect,useState} from 'react';
import type {Snapshot} from './stock-research';
import {mergeResearchSnapshots} from './research-freshness';
const pending=new Map<string,Promise<Snapshot>>();
export function useLiveStockResearch(symbol:string,initial:Snapshot|null){
 const [live,setLive]=useState<Snapshot|null>(null);
 useEffect(()=>{
  let active=true;setLive(null);const key='company-research-v2:'+symbol;
  try{const cached=JSON.parse(localStorage.getItem(key)||'null');if(cached?.data?.symbol===symbol){setLive(cached.data);if(Date.now()-cached.at<3600000)return ()=>{active=false;};}}catch{}
  if(!pending.has(symbol))pending.set(symbol,fetch('https://us-central1-stocker-fcda2.cloudfunctions.net/iwvResearchSnapshot?v=2&symbol='+encodeURIComponent(symbol)).then(async r=>{if(!r.ok)throw Error('Research unavailable');const d=await r.json();if(d.symbol!==symbol||!Array.isArray(d.financials)||!d.updatedAt)throw Error('Invalid research');return d;}).finally(()=>pending.delete(symbol)));
  pending.get(symbol)!.then(data=>{if(active)setLive(data);try{localStorage.setItem(key,JSON.stringify({at:Date.now(),data}));}catch{}}).catch(()=>{});
  return ()=>{active=false;};
 },[symbol]);
 return mergeResearchSnapshots(initial,live?.symbol===symbol?live:null);
}
