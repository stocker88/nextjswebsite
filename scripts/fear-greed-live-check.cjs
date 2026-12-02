const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const base=process.argv[2]||'https://www.stockstobuynow.ai',expected=require('../data/fear-greed.json'),share=require('../data/fear-greed-share.json');
async function get(path){let error;for(let attempt=0;attempt<3;attempt++)try{const r=await fetch(new URL(path,base),{headers:{'Sec-Fetch-Mode':'navigate','Sec-Fetch-Dest':'document'},signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,path+' Ray '+r.headers.get('cf-ray'));return Buffer.from(await r.arrayBuffer());}catch(e){error=e;if(attempt<2)await new Promise(r=>setTimeout(r,1500));}throw error;}
(async()=>{
 for(const prefix of ['','/es','/fr','/de','/ja','/ko']){
  const path=prefix+'/fear-and-greed-index/',html=(await get(path)).toString();
  const data=JSON.parse(html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1]||'null');
  assert.equal(data?.props?.pageProps?.snapshot?.timestamp,expected.timestamp,path+' reading date');
  assert.equal(data.props.pageProps.snapshot.score,expected.score,path+' score');
  assert(!html.includes('The saved snapshot is supplied through'),path+' removed paragraph');
  console.log('PASS',path,expected.timestamp.slice(0,10),expected.score);
 }
 const data=JSON.parse(await get('/fear-and-greed-index/data.json'));
 assert.equal(data.timestamp,expected.timestamp);assert(Date.now()-Date.parse(data.timestamp)<=5*86400000,'Stale reading');
 const image=await get(share.image);assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert(share.image.includes(crypto.createHash('sha256').update(image).digest('hex').slice(0,20)));
 console.log('PASS published snapshot and current share PNG');
})().catch(error=>{console.error(error);process.exitCode=1;});
