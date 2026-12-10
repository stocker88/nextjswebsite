const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'news-live-check.cjs'),'utf8');
async function check(staleResponses){
 let requests=0,waits=[],errors=[];const proc={exitCode:0};
 const stale='<news:publication_date>'+new Date(Date.now()-49*3600000).toISOString()+'</news:publication_date>';
 const fresh='<news:publication_date>'+new Date(Date.now()-3600000).toISOString()+'</news:publication_date>';
 const context={__dirname,require:n=>n==='node:fs'?{readFileSync:()=> '[]'}:require(n),process:proc,console:{log:()=>{},error:e=>errors.push(e)},AbortSignal,Date,setTimeout:(f,ms)=>{waits.push(ms);f();},fetch:async url=>({ok:true,text:async()=>url.endsWith('/news-sitemap.xml')?(++requests<=staleResponses?stale:fresh):url.endsWith('/stock-market-news/')?'<script id="__NEXT_DATA__">{"props":{"pageProps":{"items":[],"total":0}}}</script>':''})};
 await vm.runInNewContext(source,context);return {requests,waits,errors,code:proc.exitCode};
}
(async()=>{
 assert.deepEqual(await check(0),{requests:1,waits:[],errors:[],code:0});
 assert.deepEqual(await check(1),{requests:2,waits:[5000],errors:[],code:0});
 assert.deepEqual(await check(99),{requests:4,waits:[5000,15000,30000],errors:['Expired Google News entry'],code:1});
 console.log('Passed fresh, propagation recovery, and persistent-expiry rejection cases');
})().catch(e=>{console.error(e);process.exitCode=1});
