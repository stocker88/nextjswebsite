const fs=require('node:fs'),path=require('node:path');
async function main(){
 const root=path.resolve(__dirname,'../..'),base='https://www.stockstobuynow.ai';
 const read=f=>JSON.parse(fs.readFileSync(path.join(root,'data',f),'utf8'));
 const movers=read('mover-research.json'),briefings=read('market-briefings.json');
 const rows=[...movers.map(a=>({...a,path:'/news/'+a.slug+'/'})),...briefings.map(a=>({...a,path:(['premarket','post_close','weekly'].includes(a.kind)?'/news/briefings/':'/catalysts/')+a.slug+'/'}))];
 async function get(p){
  for(let attempt=0;attempt<4;attempt++){
   try{
    const r=await fetch(base+p,{signal:AbortSignal.timeout(30000),headers:{'Cache-Control':'no-cache'}});
    if(r.ok)return await r.text();
    const retryable=r.status===404||r.status===429||r.status>=500;
    if(!retryable||attempt===3)throw Object.assign(Error(p+' HTTP '+r.status),{terminal:true});
    console.log('Waiting for deployed URL',p,'HTTP',r.status);
   }catch(e){if(e.terminal||attempt===3)throw e;}
   await new Promise(resolve=>setTimeout(resolve,[5000,15000,30000][attempt]));
  }
 }
 const sitemap=await get('/sitemaps/en-1.xml');
 for(const a of rows)if(!sitemap.includes('<loc>'+base+a.path+'</loc>'))throw Error('Missing sitemap URL '+a.path);
 const latest=new Map();for(const a of [...rows].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)))if(!latest.has(a.kind||'mover'))latest.set(a.kind||'mover',a);
 for(const a of latest.values()){const html=await get(a.path);if(!html.includes(a.postId||a.id))throw Error('Wrong article at '+a.path);}
 const news=await get('/news-sitemap.xml');for(const m of news.matchAll(/<news:publication_date>([^<]+)</g))if(Date.now()-Date.parse(m[1])>48*3600000+300000)throw Error('Expired Google News entry');
 console.log('Verified',rows.length,'sitemap entries and',latest.size,'latest article types live.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
