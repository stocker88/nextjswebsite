// Browser navigation must reach packed prediction pages, not the static 404 fallback.
const assert=require('node:assert/strict'),fs=require('node:fs');
const config=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../wrangler.jsonc'),'utf8'));
assert(config.compatibility_flags?.includes('assets_navigation_has_no_effect'),'Browser navigation must not bypass the prediction Worker');
const base=process.argv[2];
if(!base){console.log('PASS browser-navigation routing configuration');process.exit(0);}
const locales=['','es','fr','de','ja','ko'];
const routes=locales.flatMap(l=>['/','/prediction/micron-technology-mu-stock-price-prediction/2030/','/prediction/tesla-stock-price-prediction/2030/','/prediction/sandisk-stock-price-prediction/2030/','/fear-and-greed-index/','/pentagon-pizza-index/','/login/','/membership/','/continue/'].map(p=>(l?'/'+l:'')+p));
routes.push('/legal/','/legal/investment-return-calculations/','/methodology/','/sitemap.xml');
(async()=>{
 for(let start=0;start<routes.length;start+=4)await Promise.all(routes.slice(start,start+4).map(async path=>{
  const response=await fetch(new URL(path,base),{headers:{'Sec-Fetch-Mode':'navigate','Sec-Fetch-Dest':'document',Accept:'text/html,application/xhtml+xml'},signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200,path);
  const body=await response.text(),title=body.match(/<title[^>]*>(.*?)<\/title>/s)?.[1]||'';
  assert(!/404|Application error/i.test(title),path+' returned an error page');
  if(path.includes('/prediction/'))assert(body.includes('Stock')&&body.includes('__NEXT_DATA__'),path+' missing prediction content');
  console.log('PASS navigation',path);
 }));
 console.log('PASS',routes.length,'browser-navigation routes across all six languages');
})().catch(e=>{console.error(e);process.exitCode=1;});
