export type CatalystLink={id:string;title:string;summary:string;date:string;href:string;symbols:string[]};
export function catalystLinks(items:any[],kind:'briefing'|'mover'):CatalystLink[]{
 return items.filter(a=>typeof a.id==='string'&&typeof a.title==='string'&&/^[a-z0-9-]+$/.test(a.slug||'')&&/^\d{4}-\d{2}-\d{2}/.test(a.sessionDate||'')).map(a=>({id:a.postId||a.id,title:a.title,summary:a.summary||'',date:a.sessionDate,href:(kind==='mover'?'/news/':['premarket','post_close','weekly'].includes(a.kind)?'/news/briefings/':'/catalysts/')+a.slug+'/',symbols:[...(a.symbols||[]),a.symbol||''].map(s=>s.toUpperCase())}));
}
export function selectCatalysts(items:CatalystLink[],symbol:string){return Array.from(new Map(items.map(a=>[a.id,a])).values()).filter(a=>a.symbols.includes(symbol.toUpperCase())).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,4);}
let cache:{at:number;items:CatalystLink[]}|null=null;let pending:Promise<CatalystLink[]>|null=null;
export function loadCatalysts(){
 if(cache&&Date.now()-cache.at<300000)return Promise.resolve(cache.items);
 if(pending)return pending;
 pending=Promise.all((['marketBriefings','moverResearchNews'] as const).map(async(name)=>{
  const rows:any[]=[],seen=new Set<string>();let after:string|null=null;
  do{const r=await fetch('https://us-central1-stocker-fcda2.cloudfunctions.net/'+name+(after?'?after='+encodeURIComponent(after):''));if(!r.ok)throw Error('Feed unavailable');const d=await r.json();if(!Array.isArray(d.items))throw Error('Invalid feed');rows.push(...d.items);after=d.next||null;if(after&&seen.has(after))throw Error('Repeated cursor');if(after)seen.add(after);}while(after);
  return catalystLinks(rows,name==='marketBriefings'?'briefing':'mover');
 })).then(parts=>{const items=parts.flat();cache={at:Date.now(),items};return items;}).finally(()=>{pending=null;});return pending;
}
