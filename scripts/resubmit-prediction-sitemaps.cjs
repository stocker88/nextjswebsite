const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const locs=xml=>[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
async function read(url){const r=await fetch(url);if(!r.ok)throw new Error(`${url}: ${r.status}`);return r.text();}
(async()=>{
 if(!process.env.GSC_SERVICE_ACCOUNT_JSON&&!process.env.GSC_OAUTH_JSON)throw new Error('Google credential missing');
 const maps=[...new Set([...locs(await read('https://www.stockstobuynow.ai/sitemap.xml')),'https://www.stockstobuynow.ai/sitemaps/predictions-2035.xml'])];
 const receipts=[],all=new Set();
 for(const url of maps){
  const urls=locs(await read(url)).filter(u=>new URL(u).pathname.includes('/prediction/'));
  if(!urls.length)continue;
  const output=execFileSync(process.execPath,['scripts/submit-google-news-sitemap.cjs'],{env:{...process.env,GSC_SITEMAP_URL:url},encoding:'utf8'});
  if(!output.includes('Submitted '))throw new Error(output);
  console.log(output.trim(),`(${urls.length} prediction URLs)`);urls.forEach(u=>all.add(u));receipts.push({sitemap:url,predictionUrls:urls.length});
 }
 if(!receipts.length)throw new Error('No prediction sitemaps');
 const languages={};for(const u of all){const l=new URL(u).pathname.split('/')[1];const lang=l==='prediction'?'en':l;languages[lang]=(languages[lang]||0)+1;}
 for(const l of ['en','es','fr','de','ja','ko'])if(!languages[l])throw new Error('Missing language '+l);
 const result={submittedAt:new Date().toISOString(),uniquePredictionUrls:all.size,languages,sitemaps:receipts};fs.writeFileSync('prediction-search-console-receipt.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
