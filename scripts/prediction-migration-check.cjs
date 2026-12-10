const fs=require('node:fs'),assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),{gzipSync,gunzipSync}=require('node:zlib'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f);
const {periodPath,periods,projection,roundedPrice}=require('../lib/prediction-periods.ts'),{predictionStocks,predictionSlug}=require('../lib/stock-predictions.ts'),{predictionHorizonCopy}=require('../lib/prediction-horizon-copy.ts'),{predictionSeo}=require('../lib/prediction-seo.ts'),{languagePath}=require('../lib/localization/routes.ts');
(async()=>{
 const stock=predictionStocks.find(s=>s.ticker==='CRWV'),slug=predictionSlug(stock),today='2026-12-10';
 const detail={symbol:'CRWV',sector:'Technology',price:50,priceDate:'2026-12-09',prices:Array.from({length:61},(_,i)=>({date:new Date(Date.UTC(2026,9,10+i)).toISOString().slice(0,10),close:50*Math.exp(i%2?.01:0)}))};
 const paragraphs=periods.map(({id})=>predictionHorizonCopy(stock,detail,id,today).paragraph.replace(/20\d\d/g,'YEAR'));
 assert.equal(new Set(paragraphs).size,periods.length,'Every horizon needs a different argument, not just a year substitution');
 for(const {id}of periods){const m=projection(detail,id,today),c=predictionHorizonCopy(stock,detail,id,today);if(m){assert(c.introduction.includes(roundedPrice(m.values[2])));assert(predictionSeo(stock.name,stock.ticker,id,'en',m.values[2]).description.includes(roundedPrice(m.values[2])));}assert(!predictionHorizonCopy(stock,null,id,today).introduction.includes('$'));}
 const canonical=periodPath(stock,'2030');assert.equal(canonical,'/prediction/'+slug+'-2030/');assert.equal(languagePath(canonical,'fr'),'/fr/prediction/'+slug+'/2030/');assert.equal(languagePath('/fr/prediction/'+slug+'/2030/','en'),canonical);
 const worker=(await import('../worker/predictions-isolated.mjs')).default;
 const props={pageProps:{stock,period:'2030'}},html='<h1>Example</h1><script id="__NEXT_DATA__">'+JSON.stringify({props})+'</script>';
 const env={PREDICTION_LANGUAGE:'en',ASSETS:{fetch:async req=>new URL(req.url).pathname==='/__localized/en/'+slug+'.json.gz'?new Response(gzipSync(JSON.stringify({'2030':html,'next-week':html,overview:html}))):new Response(null,{status:404})}};
 assert.equal(await(await worker.fetch(new Request('https://example.com'+canonical),env)).text(),html);
 const old=await worker.fetch(new Request('https://example.com/prediction/'+slug+'/2030/?utm_source=test'),env);assert.equal(old.status,308);assert.equal(old.headers.get('location'),'https://example.com'+canonical+'?utm_source=test');
 assert.equal((await worker.fetch(new Request('https://example.com/prediction/missing-stock-price-prediction/2030/'),env)).status,404);
 for(const route of [canonical,'/prediction/'+slug+'/2030/']){const r=await worker.fetch(new Request('https://example.com/_next/data/build'+route.slice(0,-1)+'.json'),env);assert.equal(r.status,200);assert.deepEqual(await r.json(),props);}
 assert.equal((await worker.fetch(new Request('https://example.com'+canonical,{method:'HEAD'}),env)).status,200);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'prediction-migration-'));try{
  for(const suffix of ['', '-2030','-2035','/next-week']){const file=path.join(dir,'prediction',slug+suffix,'index.html');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'<link rel="canonical" href="https://www.stockstobuynow.ai/prediction/'+slug+suffix+'/">'+html);}
  const coverage=require('./prediction-sitemaps.cjs').generate(dir,true);assert.equal(coverage['2030'],1);assert.equal(coverage['2035'],1);
  const pack=await require('./pack-localized-predictions.cjs').pack(dir);assert.equal(pack.packs,1);assert.equal(pack.pages,4);
  const saved=JSON.parse(gunzipSync(fs.readFileSync(path.join(dir,'__localized/en',slug+'.json.gz'))));assert(saved['2030']&&saved['2035']&&saved['next-week']);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
 console.log('PASS horizon copy, page/SEO target agreement, localized URLs, redirects with query retention, missing pages, HEAD, Next data, flat-page packing and canonical sitemaps');
})().catch(e=>{console.error(e);process.exitCode=1});
