const test=require('node:test'),assert=require('node:assert/strict');
const url='https://www.stockstobuynow.ai/institutional-api';
test('branded proxy restricts routes, preserves authorization and never caches private results',async()=>{
 const worker=(await import('../../../workers/institutional-api.mjs')).default;
 const original=global.fetch;let seen,assets=0;
 const env={ASSETS:{fetch:async()=>{assets++;return new Response('page')}}};
 try{
  global.fetch=async(...args)=>{seen=args;return Response.json({data:[]},{status:200})};
  assert.equal((await worker.fetch(new Request(url+'/'),env)).status,200);assert.equal(assets,1);
  assert.equal((await worker.fetch(new Request(url+'/v1/events'),env)).status,401);assert.equal(seen,undefined);
  assert.equal((await worker.fetch(new Request(url+'/v1/other'),env)).status,404);
  const authorization='Bearer stbn_live_'+'a'.repeat(64);
  const response=await worker.fetch(new Request(url+'/v1/events?categories=stock_research&after=42',{headers:{authorization,cookie:'private=secret'}}),env);
  assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.equal(seen[0],'https://us-central1-stocker-fcda2.cloudfunctions.net/institutionalSignalsApi/v1/events?categories=stock_research&after=42');
  assert.equal(seen[1].headers.Authorization,authorization);assert.equal(seen[1].headers.cookie,undefined);assert.equal(seen[1].redirect,'manual');
  global.fetch=async()=>Response.json({error:'active_paid_subscription_required'},{status:403});
  assert.equal((await worker.fetch(new Request(url+'/v1/catalog',{headers:{authorization}}),env)).status,403);
  global.fetch=async()=>new Response(null,{status:302,headers:{Location:'https://example.com'}});
  assert.equal((await worker.fetch(new Request(url+'/v1/events',{headers:{authorization}}),env)).status,502);
 }finally{global.fetch=original}
});
