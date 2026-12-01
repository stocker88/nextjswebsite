import assert from 'node:assert/strict';
import router from '../../worker/notification-reader.mjs';
globalThis.fetch=async()=>new Response('{}',{status:404});
const env={READER:{fetch:async r=>{assert.equal(new URL(r.url).pathname,'/notification-post/');return new Response('reader')}},RESEARCH:{fetch:async()=>new Response('public')}};
for(const path of ['/notification-post/','/stock-market-news/hello--id/?desktopAlert='+'a'.repeat(64)]){
 const r=await router.fetch(new Request('https://www.stockstobuynow.ai'+path),env);
 assert.equal(await r.text(),'reader');assert.equal(r.headers.get('Cache-Control'),'private, no-store');
}
for(const path of ['/stock-market-news/hello--id/','/stock-market-news/hello--id/?desktopAlert=invalid'])assert.equal(await (await router.fetch(new Request('https://www.stockstobuynow.ai'+path),env)).text(),'public');
console.log('Reader routes precede assets; public article routes unchanged.');
