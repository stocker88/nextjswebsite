const assert=require('node:assert/strict');
const base=process.argv[2]||'https://www.stockstobuynow.ai',language=process.argv[3]||'en',prefix=language==='en'?'':'/'+language;
const stocks=[['tesla-stock-price-prediction','TSLA'],['micron-technology-mu-stock-price-prediction','MU'],['sandisk-stock-price-prediction','SNDK'],['microsoft-stock-price-prediction','MSFT']];
async function get(path){
 let error;
 for(let attempt=0;attempt<2;attempt++)try{
  const r=await fetch(new URL(path,base),{headers:{'Sec-Fetch-Mode':'navigate','Sec-Fetch-Dest':'document'},signal:AbortSignal.timeout(30000)});
  assert.equal(r.status,200,`${path}: HTTP ${r.status}; Ray ${r.headers.get('cf-ray')}`);return await r.text();
 }catch(e){error=e;}
 throw error;
}
(async()=>{
 const assets=new Set();
 for(const [slug,symbol] of stocks)for(const year of language==='en'?['2027','2030','2035']:['2027','2030']){
  const route=prefix+'/prediction/'+slug+'/'+year+'/',html=await get(route);
  assert(!/Worker threw exception|Error 1101/.test(html),route);
  assert(html.includes('https://www.stockstobuynow.ai'+route),route+' canonical');
  const data=JSON.parse(html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1]);
  assert.equal(data.buildId,'prediction-'+language+'-v1',route+' must use the current prediction service');
  assert.equal(data.props.pageProps.stock.ticker,symbol);assert.equal(data.props.pageProps.period,year);
  const title=html.match(/<title[^>]*>(.*?)<\/title>/s)[1];assert(!title.includes('$'),route+' title must stay price-free');
  const heading=html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1];
  assert.equal(heading,title,route+' visible heading must match its own metadata title');
  if(language==='en'&&symbol==='MU')assert.equal(title,`Micron Technology (MU) Stock Price Prediction ${year}`);
  const nav=JSON.parse(await get('/_next/data/'+data.buildId+route.slice(0,-1)+'.json'));assert.equal(nav.pageProps.stock.ticker,symbol);
  for(const m of html.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))(?:\?[^"]*)?"/g))if(m[1].startsWith('/_prediction-assets/'))assets.add(m[1]);
  console.log('PASS',route,'price date',data.props.pageProps.detail?.priceDate);
 }
 for(const path of assets)await get(path);
 assert(assets.size>0,'Prediction page is missing its essential asset references');
 console.log('PASS',assets.size,'essential scripts and styles');
 if(language==='en'){const xml=await get('/sitemaps/predictions-2035.xml');assert((xml.match(/<loc>/g)||[]).length>2700,'2035 sitemap unexpectedly incomplete');console.log('PASS English 2035 sitemap');}
})().catch(e=>{console.error(e);process.exitCode=1});
