const crypto=require('node:crypto'),fs=require('node:fs');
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
 const reports=[];
 for(const year of ['2027','2030','2035']){
  const url=`https://www.stockstobuynow.ai/prediction/micron-technology-mu-stock-price-prediction-${year}/`;
  const response=await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',{method:'POST',headers,body:JSON.stringify({inspectionUrl:url,siteUrl:site?.siteUrl||'sc-domain:stockstobuynow.ai',languageCode:'en-US'})});
  const data=await response.json();reports.push({url,status:response.status,...data});
  console.log(JSON.stringify(reports.at(-1)));
 }
 fs.writeFileSync('prediction-inspection.json',JSON.stringify(reports,null,2));
 const end=new Date(Date.now()-3*86400000).toISOString().slice(0,10),start=new Date(Date.now()-30*86400000).toISOString().slice(0,10);
 const analytics=await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site?.siteUrl||'sc-domain:stockstobuynow.ai')}/searchAnalytics/query`,{method:'POST',headers,body:JSON.stringify({startDate:start,endDate:end,dimensions:['date'],rowLimit:1000,dimensionFilterGroups:[{filters:[{dimension:'page',operator:'includingRegex',expression:'^https://www\\.stockstobuynow\\.ai/prediction/'}]}]})});
 const performance={startDate:start,endDate:end,status:analytics.status,data:await analytics.json()};
 console.log('All prediction pages search performance:',JSON.stringify(performance));
 fs.writeFileSync('prediction-performance.json',JSON.stringify(performance,null,2));
 const recent=[];
 for(const scope of ['predictions','site']){
  const query={startDate:new Date(Date.now()-10*86400000).toISOString().slice(0,10),endDate:new Date().toISOString().slice(0,10),dataState:'all',dimensions:['date'],rowLimit:1000,...(scope==='predictions'?{dimensionFilterGroups:[{filters:[{dimension:'page',operator:'includingRegex',expression:'^https://www\\.stockstobuynow\\.ai/prediction/'}]}]}:{})};
  const response=await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site?.siteUrl||'sc-domain:stockstobuynow.ai')}/searchAnalytics/query`,{method:'POST',headers,body:JSON.stringify(query)});
  recent.push({scope,query,status:response.status,data:await response.json()});
 }
 console.log('Recent performance (incomplete dates identified by Google metadata):',JSON.stringify(recent));
 fs.writeFileSync('prediction-recent-performance.json',JSON.stringify(recent,null,2));
 const firstIncomplete=recent.find(r=>r.scope==='site')?.data?.metadata?.firstIncompleteDate;
 if(firstIncomplete){
  const day=n=>new Date(Date.parse(firstIncomplete+'T12:00:00Z')-n*86400000).toISOString().slice(0,10);
  const pageReports=[];
  for(const [label,startDate,endDate] of [['before',day(8),day(2)],['latestComplete',day(1),day(1)]]){
   const response=await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site?.siteUrl||'sc-domain:stockstobuynow.ai')}/searchAnalytics/query`,{method:'POST',headers,body:JSON.stringify({startDate,endDate,dimensions:['page'],rowLimit:1000})});
   pageReports.push({label,startDate,endDate,status:response.status,data:await response.json()});
  }
  const after=new Map((pageReports[1].data.rows||[]).map(r=>[r.keys[0],r]));
  const losses=(pageReports[0].data.rows||[]).map(r=>({url:r.keys[0],beforeDailyClicks:r.clicks/7,beforeDailyImpressions:r.impressions/7,after:after.get(r.keys[0])||null})).sort((a,b)=>(b.beforeDailyClicks-(b.after?.clicks||0))-(a.beforeDailyClicks-(a.after?.clicks||0)));
  const lostInspections=[];
  for(const lost of losses.slice(0,8)){
   const response=await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',{method:'POST',headers,body:JSON.stringify({inspectionUrl:lost.url,siteUrl:site?.siteUrl||'sc-domain:stockstobuynow.ai',languageCode:'en-US'})});
   lostInspections.push({...lost,status:response.status,result:await response.json()});
  }
  fs.writeFileSync('prediction-traffic-diagnosis.json',JSON.stringify({pageReports,losses,lostInspections},null,2));
  console.log('Largest traffic losses and indexing:',JSON.stringify(lostInspections));
 }

})().catch(e=>{console.error(e.message);process.exitCode=1});
