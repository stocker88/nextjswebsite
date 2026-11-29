import assert from 'node:assert/strict';
import worker from '../../worker/home-footer.mjs';
let forwarded=[];
globalThis.fetch=async req=>{forwarded.push(req.url);return new Response('unchanged research response',{status:404});};
const env={ASSETS:{fetch:async()=>new Response('localized core')}};
for(const l of ['it','pt','ar','hi']){
 for(const p of ['', 'login/','membership/','ultra/','account/','continue/']){
 const response=await worker.fetch(new Request('https://www.stockstobuynow.ai/'+l+'/'+p+'?next=%2Fcontinue%2F'),env);
 assert.equal(await response.text(),'localized core');
 }
 for(const p of ['research/example/','prediction/tesla/2030/','stocks/']){
 const response=await worker.fetch(new Request('https://www.stockstobuynow.ai/'+l+'/'+p+'?test=1'),env);
 assert.equal(response.status,404);assert.equal(await response.text(),'unchanged research response');
 assert.equal(forwarded.at(-1),'https://stockstobuynow-research.aness-hussein-ali.workers.dev/'+l+'/'+p+'?test=1');
 }
}
console.log('Guard passed: only four-language core pages served; other paths preserve previous research handler');
