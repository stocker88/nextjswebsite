const crypto=require('node:crypto'),fs=require('node:fs');
const nativeFetch=globalThis.fetch;globalThis.fetch=(url,options={})=>nativeFetch(url,{...options,signal:AbortSignal.timeout(60000)});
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

 const sitemap='https://www.stockstobuynow.ai/market-recap/sitemap.xml';
 const submissionUrl='https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(site.siteUrl)+'/sitemaps/'+encodeURIComponent(sitemap);
 const prior=await fetch(submissionUrl,{headers});const priorData=await prior.json();
 const sub=prior.ok&&Date.now()-Date.parse(priorData.lastSubmitted)<3600000?{status:200,ok:true}:await fetch(submissionUrl,{method:'PUT',headers});
 const receipt=await fetch(submissionUrl,{headers});
 const report={checkedAt:new Date().toISOString(),submission:{url:sitemap,status:sub.status,accepted:sub.ok,receipt:await receipt.json()},reports:[]};
 for(const path of ['why-is-the-stock-market-crashing/','why-is-the-stock-market-down-today/','market-recap/2026-12-10/']){
 const url='https://www.stockstobuynow.ai/'+path;
 fs.writeFileSync('publication-indexing-report.json',JSON.stringify(report,null,2));
 const response=await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',{method:'POST',headers,body:JSON.stringify({inspectionUrl:url,siteUrl:site.siteUrl,languageCode:'en-US'})});
 const data=await response.json();report.reports.push({url,httpStatus:response.status,...data});
 }
 fs.writeFileSync('publication-indexing-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 if(!sub.ok)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1});
