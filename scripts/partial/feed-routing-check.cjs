const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {groups,route}=require('./route-feed-pages.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'feed-routing-')),cwd=process.cwd();process.chdir(temp);process.env.CLOUDFLARE_API_TOKEN='test';
const protectedRoute={id:'reader',pattern:'www.stockstobuynow.ai/stock-market-news/*',script:'stockstobuynow-notification-reader'};
let rows=[protectedRoute,{id:'home',pattern:'www.stockstobuynow.ai/',script:'homepage'}];
global.fetch=async(url,options)=>{const method=options.method,body=options.body&&JSON.parse(options.body);let result;
 if(url.includes('/zones?'))result=[{id:'zone'}];
 else if(method==='GET')result=structuredClone(rows);
 else if(method==='POST'){result={id:String(rows.length),...body};rows.push(result);}
 else {const id=url.split('/').at(-1);result={id,...body};rows=rows.map(r=>r.id===id?result:r);}
 return {ok:true,json:async()=>({success:true,result})};
};
(async()=>{try{
 await route('news');await route('results');const once=JSON.stringify(rows);await route('news');await route('results');assert.equal(JSON.stringify(rows),once);
 assert.deepEqual(rows.find(r=>r.id==='reader'),protectedRoute);
 assert(!groups.news.paths.includes('/stock-market-news/*'));
 rows.find(r=>r.pattern==='www.stockstobuynow.ai/catalysts').script='unexpected-owner';const before=JSON.stringify(rows);await assert.rejects(()=>route('news'),/Unexpected owner/);assert.equal(JSON.stringify(rows),before);
 console.log('PASS: current indexes routed; member articles and unrelated routes preserved; idempotent; unexpected owners rejected before mutation');
}finally{process.chdir(cwd);fs.rmSync(temp,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
