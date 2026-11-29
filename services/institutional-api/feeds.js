'use strict';
const {project,canonical}=require('./core');
const CATALOG=[
 ['stock_research','primary','Stocks & Options · stock research','enabled','Published stock ideas. A stock idea does not imply a specific option contract.'],
 ['index_inclusion','primary','Index inclusion candidates','enabled','Reviewed index-inclusion candidate research, not confirmed index admission.'],
 ['hedge_fund_signal','primary','Hedge-fund stock signals','enabled','Published stock research based on fund holdings changes; separate from general fund disclosures.'],
 ['long_option','primary','Long options','pending','The three Options Prediction choices: Ambitious, High Risk and Speculative. Verified contract publication is not connected yet.'],
 ['admin_stock','primary','Admin Insights · stocks','enabled','Verified admin stock posts and replies published through the authenticated backend.'],
 ['admin_option','primary','Admin Insights · options','enabled','Verified admin option posts and replies; attached contract parameters when supplied.'],
 ['ultra_option','primary','Ultra Options','enabled','Published Ultra contracts, premiums, expiries and research.'],
 ['earnings_prediction','supporting','Earnings predictions','enabled','Per-ticker estimated earnings surprise percentage; not a price-return forecast.'],
 ['rumor','supporting','Rumors','enabled','Protected rumor headlines and verified admin rumor posts; unconfirmed information.'],
 ['insider_activity','supporting','Insiders · insider transactions','enabled','Published research on insider disclosures.'],
 ['fund_activity','supporting','Insiders · fund holdings','enabled','Published research on fund holding disclosures.'],
 ['politician_activity','supporting','Insiders · politician disclosures','enabled','Published research on politician trade disclosures.'],
 ['unusual_options','supporting','Unusual Volume · options','enabled','Screened option-volume candidates, not confirmed buying or trade recommendations.'],
 ['market_prediction','supporting','Market Trends','enabled','Verified admin publications containing the word market, not a numerical price forecast.'],
 ['pre_earnings','supporting','Pre Earnings','pending','The app countdown screen is not yet a separate API event source.'],
].map(([id,group,label,status,description])=>({id,group,label,status,description}));
const byId=new Map(CATALOG.map(x=>[x.id,x]));
const str=(v,n=24000)=>typeof v==='string'?v.slice(0,n):null;
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const ts=v=>{if(v?.toDate)v=v.toDate();if(typeof v==='number')v=v<1e12?v*1000:v;const d=new Date(v);return v!=null&&!Number.isNaN(+d)?d.toISOString():null};
const symbols=xs=>[...new Set((xs||[]).filter(x=>typeof x==='string'&&/^[A-Za-z0-9.^=-]{1,24}$/.test(x)).map(x=>x.toUpperCase()))];
const pick=(v,keys)=>Object.fromEntries(keys.filter(k=>typeof v?.[k]==='string'||typeof v?.[k]==='boolean'||num(v?.[k])!==null).map(k=>[k,typeof v[k]==='string'?v[k].slice(0,2000):v[k]]));
function base(category,id,d={}){return {id,category,group:byId.get(category).group,asset_class:'equity',symbols:[],title:null,research:null,published_at:null,...d};}
function projections(source,id,d){
 if(!d||d.status==='draft'||d.isDraft===true||d.isDeleted===true)return [];
 if(source==='publisher'){
  if(d.verifiedPublisher!==true||!['VJ3byB7ZmJPnDjp0mJqbr6AycUU2','JQEXmlYveAVQIaWgyqZimZ2IGPX2','server:rumors'].includes(d.publisherUid))return [];
  if(!['post','reply','rumor'].includes(d.kind))return [];
  const text=[d.title,d.text].filter(x=>typeof x==='string').join('\n');
  const categories=d.kind==='rumor'?['rumor']:[d.isOptions?'admin_option':'admin_stock'];
  if(d.kind!=='rumor'&&/\brumou?rs?\b/i.test(text))categories.push('rumor');
  if(d.kind!=='rumor'&&/\bmarket\b/i.test(text))categories.push('market_prediction');
  return categories.map(category=>base(category,category+':'+id,{asset_class:d.isOptions?'options':'equity',symbols:symbols(d.symbols),title:str(d.title,500),research:str(d.text),published_at:ts(d.publishedAt),publication_kind:d.kind,source_path:str(d.sourcePath,500),post_id:str(d.postId,128),parent_id:str(d.parentId,128),unconfirmed:category==='rumor',source_url:str(d.sourceUrl,2000),option_legs:(d.optionLegs||[]).slice(0,16).map(l=>({symbol:str(l.ticker,24),type:l.isCall?'call':'put',strike:num(l.strike),expiry:str(l.maturity,10),premium:num(l.premium),quantity:num(l.quantity)}))}));
 }
 if(source==='stocksToBuyAnalyst'){const s=project(source,id,d);return s?[{...s,category:'stock_research',group:'primary'}]:[];}
 if(source==='ultra'){
  if(d.channel!=='ultra'||d.assetType!=='option'||!symbols([d.symbol]).length||!['call','put'].includes(d.side))return [];
  return [base('ultra_option','ultra:'+id,{asset_class:'options',symbols:symbols([d.symbol]),title:str(d.title,500),research:str(d.body),published_at:ts(d.createdAt),updated_at:ts(d.updatedAt),reference_price:num(d.entrySpot),premium_status:str(d.premiumStatus,50)||'recorded',option_legs:[{symbol:d.symbol,type:d.side,strike:num(d.strike),premium:d.premiumStatus==='pending'?null:num(d.premium),expiry:str(d.expiry,10)}],calendar_event:d.calendarEvent?pick(d.calendarEvent,['kind','date','title']):null})];
 }
 if(source==='indexCandidates'){
  const r=d.report;
  if(d.reviewed!==true||d.isMuted===true||d.isCurrent===false||d.researchSource!=='index-candidates-v1'||!r||r.id!==id||!symbols([r.symbol]).length||!r.title||!r.text)return [];
  return [base('index_inclusion','indexCandidates:'+id,{symbols:symbols([r.symbol]),title:str(r.title,500),research:str(r.text),published_at:ts(d.reviewedAt),as_of:ts(r.asOf),candidate_status:'candidate',company_name:str(r.companyName,200),market_cap:num(r.marketCap),indexes:(Array.isArray(r.indexes)?r.indexes:[]).slice(0,20).map(v=>typeof v==='string'?str(v,200):pick(v,['id','name','index','status','reason','score','eligible','announcementDate','effectiveDate'])),sources:(r.sources||[]).slice(0,100).map(v=>typeof v==='string'?{url:str(v,2000)}:pick(v,['title','url']))})];
 }
 // Rumor collection is client-writable in current live rules; fail closed.
 if(source==='rumors')return [];
 if(source==='smartMoney'){
  if(d.status!=='published'||d.noActivity===true)return [];
  const map={insiders:'insider_activity',funds:'fund_activity',politicians:'politician_activity',insider_buys:'insider_activity',insider_sales:'insider_activity',fund_activity:'fund_activity',politician_activity:'politician_activity'};
  const category=map[d.signalCategory]||map[d.kind];if(!category)return [];
  const output=[base(category,'smartMoney:'+id,{symbols:symbols(d.symbols),title:str(d.title,500),research:[str(d.summary),...(d.sections||[]).slice(0,20).map(s=>[str(s.heading,200),str(s.text,5000)].filter(Boolean).join('\n'))].filter(Boolean).join('\n\n').slice(0,24000),published_at:ts(d.publishedAt),updated_at:ts(d.updatedAt),disclosures:(d.rows||[]).slice(0,100).map(r=>pick(r,['symbol','company','investor','role','action','eventDate','filedDate','period','amount','value','shares','previousShares','changeShares','weight','securityType','sourceUrl'])),sources:(d.sources||[]).slice(0,100).map(s=>pick(s,['title','url']))})];
  if(d.signalCategory==='funds'&&d.signal&&d.kind==='fund_activity')output.push({...output[0],id:'hedgeFundSignal:'+id,category:'hedge_fund_signal',group:'primary',disclosure_signal:pick(d.signal,['label','investors','records','filedDate'])});
  return output;
 }
 if(source==='earnings'){
  let values;try{values=typeof d.aiEarnings==='string'?JSON.parse(d.aiEarnings):d.aiEarnings}catch{return []}if(!values||Array.isArray(values))return [];
  return Object.entries(values).filter(([s,v])=>symbols([s]).length&&num(v)!==null).map(([s,v])=>base('earnings_prediction','earnings:'+s,{symbols:symbols([s]),published_at:ts(d.dateUnix)||ts(d.date),estimated_eps_surprise_pct:v,model_version:str(d.modelVersion,100)}));
 }
 if(source==='unusual'){
  if(d.status!=='ready'||d.version!==1)return [];
  return (d.candidates||[]).slice(0,150).filter(c=>c.id&&symbols([c.symbol]).length).map(c=>base('unusual_options','unusual:'+c.id,{asset_class:'options',symbols:symbols([c.symbol]),published_at:ts(c.asOf)||ts(d.generatedAt),session_date:str(d.sessionDay,10),contract:{type:'call',...pick(c,['id','symbol','expiry','strike','dte','moneyness','volume','oi','volOi','relativeVolume','estimatedPremium','score','asOf','status','openingStatus','spotBasis','referencePriceAsOf'])},partial:d.partial===true}));
 }
 return [];
}
function changes(source,id,before,after){
 // Provider unavailability is not withdrawal of every screened item.
 if(source==='unusual'&&after&&(after.status!=='ready'||after.version!==1))return [];
 if(source==='earnings'&&after){try{const v=typeof after.aiEarnings==='string'?JSON.parse(after.aiEarnings):after.aiEarnings;if(!v||Array.isArray(v)||typeof v!=='object')return [];}catch{return []}}
 const a=new Map(projections(source,id,before).map(s=>[s.id,s])),b=new Map(projections(source,id,after).map(s=>[s.id,s]));return [...new Set([...a.keys(),...b.keys()])].sort().flatMap(id=>canonical(a.get(id))===canonical(b.get(id))?[]:[{before:a.get(id)||null,after:b.get(id)||null}]);}
const bad=message=>Object.assign(new Error(message),{status:400});
function filters(q){
 const list=(name)=>{if(q[name]===undefined)return [];if(typeof q[name]!=='string'||!q[name]||q[name].length>500)throw bad('Invalid '+name);return [...new Set(q[name].split(','))]};
 const categories=list('categories'),tickers=[...new Set(list('symbols').map(x=>x.toUpperCase()))];
 if(categories.some(x=>!byId.has(x)))throw bad('Unknown category. See /v1/catalog.');
 if(categories.some(x=>byId.get(x).status!=='enabled'))throw bad('Requested category is not connected yet. See /v1/catalog.');
 if(tickers.length>25||tickers.some(x=>!symbols([x]).length))throw bad('Invalid symbols (maximum 25).');
 if(q.group!==undefined&&!['primary','supporting'].includes(q.group))throw bad('Invalid group.');
 return {categories,symbols:tickers,group:q.group||null};
}
function matches(e,f){const s=e.signal||{},cats=e.categories||[s.category||'stock_research'];return (!f.categories.length||cats.some(x=>f.categories.includes(x)))&&(!f.group||cats.some(x=>byId.get(x)?.group===f.group))&&(!f.symbols.length||(e.symbols||s.symbols||[]).some(x=>f.symbols.includes(x)));}
function pageEvents(events,after,count,f){let last=after,i=0;const data=[];for(;i<Math.min(events.length,500);i++){const e=events[i];last=e.sequence;if(matches(e,f)){const {sequence,...item}=e;data.push(item);if(data.length===count){i++;break;}}}return {data,next_cursor:String(last),has_more:i<events.length};}
module.exports={CATALOG,projections,changes,filters,matches,pageEvents};
