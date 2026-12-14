const fs=require('node:fs'),path=require('node:path');
async function main(){
 const root=path.resolve(__dirname,'../..'),base='https://www.stockstobuynow.ai';
 const read=f=>JSON.parse(fs.readFileSync(path.join(root,'data',f),'utf8'));
 const movers=read('mover-research.json'),briefings=read('market-briefings.json');
 const rows=[...movers.map(a=>({...a,path:'/news/'+a.slug+'/'})),...briefings.map(a=>({...a,path:(['premarket','post_close','weekly','market_outlook'].includes(a.kind)?'/news/briefings/':'/catalysts/')+a.slug+'/'}))];
 async function get(p,validate=()=>{}){
  for(let attempt=0;attempt<4;attempt++){
   try{
    const r=await fetch(base+p,{signal:AbortSignal.timeout(30000),headers:{'Cache-Control':'no-cache'}});
    if(r.ok){const body=await r.text();validate(body);return body;}
    const retryable=r.status===404||r.status===429||r.status>=500;
    if(!retryable||attempt===3)throw Object.assign(Error(p+' HTTP '+r.status),{terminal:true});
    console.log('Waiting for deployed URL',p,'HTTP',r.status);
   }catch(e){if(e.terminal||attempt===3)throw e;}
   await new Promise(resolve=>setTimeout(resolve,[5000,15000,30000][attempt]));
  }
 }
 await get('/sitemaps/en-1.xml',sitemap=>{
  for(const a of rows)if(!sitemap.includes('<loc>'+base+a.path+'</loc>'))throw Error('Missing sitemap URL '+a.path);
 });
 const latest=new Map();for(const a of [...rows].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)))if(!latest.has(a.kind||'mover'))latest.set(a.kind||'mover',a);
 for(const a of latest.values())await get(a.path,html=>{if(!html.includes(a.postId||a.id))throw Error('Wrong article at '+a.path);});
 // Check the actual landing pages too: individual articles can be fresh while indexes are misrouted.
 for(const [path,items] of [['/news/',rows.filter(a=>a.path.startsWith('/news/'))],['/catalysts/',rows.filter(a=>a.path.startsWith('/catalysts/'))]]){
  await get(path,html=>{for(const item of items)if(!html.includes('href="'+item.path+'"'))throw Error('Missing section entry '+item.path);});
 }
 const research=read('research.json');
 await get('/stock-market-news/',html=>{const match=html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);const props=match&&JSON.parse(match[1]).props.pageProps;if(!props||props.items?.[0]?.id!==research[0]?.id||props.total!==research.length)throw Error('Stale research listing');});
 // Validate within the bounded retry loop: the prior sitemap may briefly remain at an edge after deployment.
 await get('/news-sitemap.xml',news=>{for(const m of news.matchAll(/<news:publication_date>([^<]+)</g))if(Date.now()-Date.parse(m[1])>48*3600000+300000)throw Error('Expired Google News entry');});
 console.log('Verified',rows.length,'sitemap entries and',latest.size,'latest article types live.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
