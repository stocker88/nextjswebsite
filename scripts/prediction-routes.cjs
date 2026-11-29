const fs=require('node:fs'),assert=require('node:assert/strict');
async function routesFor(language){
 assert(['en','es','fr','de','ja','ko'].includes(language));
 const host='www.stockstobuynow.ai',prefix=language==='en'?'':'/'+language;
 const ids=new Set(['prediction-'+language+'-v1']);
 for(const path of new Set(['/',prefix+'/'])){
  const r=await fetch('https://'+host+path,{signal:AbortSignal.timeout(30000)});assert(r.ok,'Cannot read current navigation build');
  const html=await r.text(),m=html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);assert(m,'Missing current build data');
  const id=JSON.parse(m[1]).buildId;assert(/^[a-zA-Z0-9_-]+$/.test(id));ids.add(id);
 }
 const patterns=[host+prefix+'/prediction*',host+'/_prediction-assets/'+language+'/*',...Array.from(ids,id=>host+'/_next/data/'+id+prefix+'/prediction*')];
 if(language==='en')patterns.push(host+'/sitemaps/predictions-2035.xml*');
 for(const pattern of patterns)assert(!pattern.slice(0,-1).includes('*'),'Infix wildcards are not valid Cloudflare routes');
 return patterns.map(pattern=>({pattern,zone_name:'stockstobuynow.ai'}));
}
module.exports={routesFor};
if(require.main===module)(async()=>{
 const language=process.argv[2],routes=await routesFor(language);
 fs.writeFileSync('wrangler.prediction-routes.generated.json',JSON.stringify({name:'stockstobuynow-predictions-'+language,account_id:'4e00a3eed53a095fe547ea7a997ebc51',compatibility_date:'2026-11-25',routes},null,2));
 console.log('Validated prediction routes:',language,routes.length);
})().catch(e=>{console.error(e);process.exitCode=1});
