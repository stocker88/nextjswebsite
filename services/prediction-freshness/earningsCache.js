const {createHash}=require('crypto');
const HOUR=3600000,DAY=24*HOUR;
// Daily research charts may refresh after the saved heatmap advances. Keep the
// full adjusted-price source warm intraday, but do not retain it for a week.
const TTL={ 'house-trades-by-name':DAY,'senate-trades-by-name':DAY, 'revenue-product-segmentation':DAY,'balance-sheet-statement':DAY,'cash-flow-statement':DAY, 'historical-price-eod/full':7*DAY,'income-statement':DAY,'market-capitalization-batch':14*DAY,'sector-performance-snapshot':DAY,'company-screener':14*DAY,profile:14*DAY,'ratios-ttm':14*DAY,earnings:7*DAY,'analyst-estimates':14*DAY,'historical-price-eod/dividend-adjusted':6*HOUR,'stock-peers':30*DAY,'earnings-calendar':DAY,'nasdaq-timing':DAY };
function identity(endpoint,params){
 const stable={...params};
 // The rolling window moves every day; the cache belongs to the ticker.
 if(['historical-price-eod/dividend-adjusted','historical-price-eod/full'].includes(endpoint)){delete stable.from;delete stable.to;}
 if(endpoint==='historical-price-eod/full' && Date.parse(params.to)-Date.parse(params.from)>1800*DAY)stable.historyWindow='five-years';
 const query=Object.keys(stable).sort().map(k=>[k,stable[k]]);
 return endpoint.replace(/[^a-z0-9-]/gi,'_')+'/'+createHash('sha256').update(JSON.stringify(query)).digest('hex');
}
function createCachedApi({read,write,claim,fetch,clock=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 const pending=new Map();
 function result(entry,stale=false){const rows=entry.rows.slice();Object.defineProperty(rows,'sourceCache',{value:{updatedAt:entry.updatedAt,stale}});return rows;}
 async function load(endpoint,params,key){
  const currentDay=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(clock()));
  const ttl=endpoint==='earnings-calendar'&&params.from<=currentDay&&params.to>=currentDay?5*60000:endpoint==='income-statement'&&params.period==='quarter'?6*HOUR:TTL[endpoint];if(!ttl)throw new Error('Unsupported cached data source');
  let old=await read(key);const fresh=e=>e&&Array.isArray(e.rows)&&clock()-Date.parse(e.updatedAt)<ttl;
  if(fresh(old))return result(old);
  if(old?.retryAfter>clock()){
   if(Array.isArray(old.rows))return result(old,true);
   throw new Error('Source retry is cooling down');
  }
  // A persistent lease also prevents separate function instances filling the same cache.
  if(!await claim(key)){
   if(Array.isArray(old?.rows))return result(old,true);
   for(let n=0;n<5;n++){await sleep(1000);old=await read(key);if(fresh(old))return result(old);}
   throw new Error('Source refresh already in progress');
  }
  try{
   console.log('Earnings source refresh',endpoint,params.symbol||params.from||'universe');
   const rows=await fetch(endpoint,params);if(!Array.isArray(rows))throw new Error('Invalid source data');
   if(!rows.length&&old?.rows?.length)throw new Error('Empty replacement would discard saved data');
   if(!rows.length&&['company-screener','profile','historical-price-eod/dividend-adjusted'].includes(endpoint))throw new Error('Empty required source');
   const entry={endpoint,params,updatedAt:new Date(clock()).toISOString(),rows};
   await write(key,entry);return result(entry);
  }catch(error){
   try{await write(key,{...(old||{endpoint,params}),retryAfter:clock()+(endpoint==='earnings-calendar'&&params.from<=currentDay&&params.to>=currentDay?5*60000:6*HOUR),lastFailureAt:new Date(clock()).toISOString()});}catch{ /* A storage outage must not hide data already read successfully. */ }
   if(Array.isArray(old?.rows))return result(old,true);
   throw error;
  }
 }
 return async(endpoint,params)=>{const key=identity(endpoint,params);if(pending.has(key))return pending.get(key);const task=load(endpoint,params,key);pending.set(key,task);try{return await task;}finally{pending.delete(key);}};
}
module.exports={TTL,identity,createCachedApi};
