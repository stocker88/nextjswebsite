const crypto=require('node:crypto'),fs=require('node:fs');
const nativeFetch=globalThis.fetch;globalThis.fetch=(url,options={})=>nativeFetch(url,{...options,signal:AbortSignal.timeout(20000)});
(async()=>{
 const c=JSON.parse(process.env.GSC_SERVICE_ACCOUNT_JSON||process.env.GSC_OAUTH_JSON||'null');
 if(!c)throw Error('Search Console credential missing');
 let body;
 if(c.private_key){const now=Math.floor(Date.now()/1000),enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const claim=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:c.client_email,scope:'https://www.googleapis.com/auth/webmasters',aud:c.token_uri||'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
  body={grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:claim+'.'+crypto.sign('RSA-SHA256',Buffer.from(claim),c.private_key).toString('base64url')};
 }else body={grant_type:'refresh_token',client_id:c.client_id,client_secret:c.client_secret,refresh_token:c.refresh_token};
 const t=await fetch(c.token_uri||'https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams(body)}),token=await t.json();
 if(!t.ok||!token.access_token)throw Error('Google OAuth failed: '+t.status);
 const headers={authorization:'Bearer '+token.access_token,'content-type':'application/json',...(c.quota_project_id?{'x-goog-user-project':c.quota_project_id}:{})};
 const r=await fetch('https://www.googleapis.com/webmasters/v3/sites',{headers}),sites=await r.json();
 const properties=(sites.siteEntry||[]).filter(s=>s.siteUrl.includes('stockstobuynow.ai'));
 console.log('Accessible site properties:',JSON.stringify(properties));
 const site=properties.find(s=>s.siteUrl==='sc-domain:stockstobuynow.ai')||properties.find(s=>s.siteUrl==='https://www.stockstobuynow.ai/');

 const decode=s=>s.replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&apos;',"'");
 const maps=['https://www.stockstobuynow.ai/news-sitemap.xml','https://www.stockstobuynow.ai/sitemaps/en-1.xml'];
 const urls=new Map();
 for(const map of maps){const response=await fetch(map);if(!response.ok)throw Error('Sitemap unavailable: '+response.status+' '+map);const xml=await response.text();
  for(const match of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)){const block=match[1],url=decode(block.match(/<loc>(.*?)<\/loc>/)?.[1]||'');if(!/^https:\/\/www\.stockstobuynow\.ai\/(news|catalysts)\/.+/.test(url))continue;
   urls.set(url,{url,publicationDate:block.match(/<news:publication_date>(.*?)<\/news:publication_date>/)?.[1]||urls.get(url)?.publicationDate||null});}}
 const all=[...urls.values()].sort((a,b)=>a.url.localeCompare(b.url));
 // Rotate through every public article, keeping the inspection budget below 2,000/day.
 const offset=(Math.floor(Date.now()/3600000)*60)%Math.max(all.length,1);
 // Newly published pages must be checked promptly, not wait for the archive rotation.
 const recent=all.filter(row=>{const age=Date.now()-Date.parse(row.publicationDate);return Number.isFinite(age)&&age>=0&&age<=48*3600000;}).sort((a,b)=>Date.parse(b.publicationDate)-Date.parse(a.publicationDate));
 // Always inspect the newest 40; rotate the remaining 20 slots through older recent pages.
 const selected=recent.slice(0,40);
 const remainingRecent=recent.slice(40);
 const recentOffset=remainingRecent.length?(Math.floor(Date.now()/3600000)*20)%remainingRecent.length:0;
 for(let i=0;i<remainingRecent.length&&selected.length<60;i++)selected.push(remainingRecent[(recentOffset+i)%remainingRecent.length]);
 const selectedUrls=new Set(selected.map(row=>row.url));
 for(let i=0;i<all.length&&selected.length<60;i++){const row=all[(offset+i)%all.length];if(!selectedUrls.has(row.url)){selected.push(row);selectedUrls.add(row.url);}}
 const reports=[];
 async function inspect(row){
 try {
  const live=await fetch(row.url,{redirect:'follow'}),html=await live.text();
  const response=await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',{method:'POST',headers,body:JSON.stringify({inspectionUrl:row.url,siteUrl:site?.siteUrl||'sc-domain:stockstobuynow.ai',languageCode:'en-US'})});
  const data=await response.json();const index=data.inspectionResult?.indexStatusResult||{};
  const entry={...row,checkedAt:new Date().toISOString(),liveStatus:live.status,inspectionHttpStatus:response.status,indexStatus:index,inspectionUrl:data.inspectionResult?.inspectionResultLink||null,error:data.error||null,hasPublishedTime:/article:published_time/.test(html),hasDatePublished:/datePublished/.test(html),hasTimeElement:/<time[^>]*dateTime=|<time[^>]*datetime=/i.test(html)};
  reports.push(entry);
 }catch(e){reports.push({...row,checkedAt:new Date().toISOString(),error:String(e.message),inspectionHttpStatus:0,liveStatus:0,indexStatus:{}});}
 fs.writeFileSync('publication-indexing-report.json',JSON.stringify({checkedAt:new Date().toISOString(),totalArticles:all.length,offset,checked:reports.length,reports},null,2));
 }
 for(let i=0;i<selected.length;i+=4){await Promise.all(selected.slice(i,i+4).map(inspect));console.log('Inspected '+reports.length+' articles');if(reports.some(r=>r.inspectionHttpStatus===429))break;}
 fs.writeFileSync('publication-indexing-report.json',JSON.stringify({checkedAt:new Date().toISOString(),totalArticles:all.length,offset,checked:reports.length,reports},null,2));
 console.log(JSON.stringify({totalArticles:all.length,checked:reports.length,indexed:reports.filter(r=>r.indexStatus.verdict==='PASS').length,technicalFailures:reports.filter(r=>r.liveStatus!==200||r.inspectionHttpStatus!==200).length}));
 if(reports.some(r=>r.liveStatus!==200||r.inspectionHttpStatus!==200))process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1});
