// Route refreshed feed listings to their publisher without intercepting member articles.
const fs=require('node:fs');
const groups={
 news:{service:'stockstobuynow-mover-news',paths:['/news','/news/*','/catalysts','/catalysts/*','/stock-market-news','/stock-market-news/','/stock-market-news/page/*','/_mover-news-assets/*']},
 results:{service:'stockstobuynow-option-results',paths:['/results','/results/*','/_option-results-assets/*']},
};
async function route(group){
 const config=groups[group];if(!config)throw Error('Expected news or results');
 const token=process.env.CLOUDFLARE_API_TOKEN;if(!token)throw Error('Missing Cloudflare credential');
 async function api(path,method='GET',body){const r=await fetch('https://api.cloudflare.com/client/v4'+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok||!d.success)throw Error('Route API failed: '+r.status+' '+JSON.stringify(d.errors));return d.result;}
 const zones=await api('/zones?name=stockstobuynow.ai');if(zones.length!==1)throw Error('Ambiguous zone');
 const prefix='/zones/'+zones[0].id+'/workers/routes',before=await api(prefix),patterns=config.paths.map(p=>'www.stockstobuynow.ai'+p);
 fs.writeFileSync(group+'-feed-routes-before.json',JSON.stringify(before,null,2));
 // Preflight every owner before any mutation.
 for(const pattern of patterns){const matches=before.filter(r=>r.pattern===pattern);if(matches.length>1)throw Error('Duplicate route '+pattern);if(matches.length&&!['stockstobuynow-research',config.service].includes(matches[0].script))throw Error('Unexpected owner of '+pattern+': '+matches[0].script);}
 for(const pattern of patterns){const old=before.find(r=>r.pattern===pattern);if(old?.script===config.service)continue;await api(prefix+(old?'/'+old.id:''),old?'PUT':'POST',{pattern,script:config.service});console.log('Routed',pattern,'to',config.service);}
 const after=await api(prefix);
 for(const pattern of patterns)if(!after.some(r=>r.pattern===pattern&&r.script===config.service))throw Error('Route missing after update: '+pattern);
 for(const old of before.filter(r=>!patterns.includes(r.pattern)))if(!after.some(r=>JSON.stringify(r)===JSON.stringify(old)))throw Error('Unrelated route changed: '+old.pattern);
}
if(require.main===module)route(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={groups,route};
