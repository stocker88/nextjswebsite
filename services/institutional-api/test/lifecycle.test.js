const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const core=require('../core'),catalog=require('../stripe-catalog');
function harness(){const store=new Map([[core.ROOT,{enabled:true,sequence:0}],[core.ROOT+'/organizations/firm',{customerId:'cus_firm',fromSequence:0}]]);let paid=true;
const snap=(path)=>({id:path.split('/').at(-1),exists:store.has(path),data:()=>store.get(path)});
function ref(path){return {path,collection:n=>query(path+'/'+n),get:async()=>snap(path),set:async(d,o)=>store.set(path,o?.merge?{...store.get(path),...d}:d),create:async d=>{assert(!store.has(path));store.set(path,d)}}}
function query(path,filter=()=>true,after=-1,max=Infinity){return {path,doc:id=>ref(path+'/'+id),where:(k,op,v)=>query(path,d=>filter(d)&&d[k]===v,after,max),orderBy:()=>query(path,filter,after,max),startAfter:n=>query(path,filter,n,max),limit:n=>query(path,filter,after,n),get:async()=>{const docs=[...store].filter(([k,v])=>k.startsWith(path+'/')&&!k.slice(path.length+1).includes('/')&&filter(v)&&(v.sequence===undefined||v.sequence>after)).sort((a,b)=>(a[1].sequence||0)-(b[1].sequence||0)).slice(0,max).map(([k])=>snap(k));return {docs,size:docs.length}}}}
const db={doc:ref,runTransaction:async fn=>fn({get:r=>r.get(),set:(r,d,o)=>r.set(d,o),create:(r,d)=>r.create(d),update:(r,d)=>r.set(d,{merge:true})})};class HttpsError extends Error{constructor(code,message){super(message);this.code=code}}
const b={firestore:{document:()=>({onWrite:fn=>fn})},https:{onRequest:fn=>fn,onCall:fn=>fn}};const exports={};
const fetch=async url=>({ok:true,json:async()=>url.includes('/customers/')?{id:'cus_firm',metadata:{institutional_uid:'firm'}}:{data:[{status:paid?'active':'past_due',metadata:{institutional_uid:'firm'},customer:'cus_firm',current_period_end:Math.floor(Date.now()/1000)+3600,items:{data:[{quantity:1,price:{id:catalog.id,unit_amount:10000000,currency:'usd',recurring:{interval:'month',interval_count:1}}}]},latest_invoice:{status:'paid',paid:true,currency:'usd',amount_paid:10000000}}]}});
vm.runInNewContext(fs.readFileSync(require.resolve('../index'),'utf8'),{exports,require:n=>n==='firebase-functions'?{runWith:()=>b,https:{HttpsError}}:n==='firebase-admin'?{initializeApp(){},firestore:()=>db}:require('../'+n.replace('./','')),URLSearchParams,fetch,AbortSignal,Date,process:{env:{INSTITUTIONAL_STRIPE_KEY:'fixture'}}});
return {exports,store,setPaid:v=>paid=v,context:{auth:{uid:'firm',token:{email_verified:true}}}}}
function res(){return {code:200,set(){return this},status(n){this.code=n;return this},json(d){this.body=d;return this}}}
test('rumor mirror rejects pre-cutover events and protects current state against stale retries',async()=>{
 const h=harness(),root=h.store.get(core.ROOT);h.store.set(core.ROOT,{...root,rumorTrustedAfter:'2026-11-29T10:00:00Z'});
 const write=(n,d)=>h.exports.mirrorInstitutionalRumor({after:{exists:!!d,data:()=>d}},{params:{id:'rumor'},timestamp:n});
 const row={title:'MU unconfirmed rumor',tickers:['MU'],sourceUrl:'https://example.com/news',email:'private'};
 await write('2026-11-29T09:00:00Z',row);assert.equal([...h.store.keys()].filter(x=>x.includes('/publishers/')).length,0);
 await write('2026-11-29T11:00:00Z',row);const path=core.ROOT+'/publishers/'+core.sha('rumors/rumor');let d=h.store.get(path);assert.equal(d.verifiedPublisher,true);assert(!JSON.stringify(d).includes('private'));
 await write('2026-11-29T12:00:00Z',null);await write('2026-11-29T11:30:00Z',row);assert.equal(h.store.get(path).isDeleted,true);
});
test('raw editorial changes withdraw verified records without promoting forged content',async()=>{
 const h=harness(),path='posts/p',ref=core.ROOT+'/publishers/'+core.sha(path);
 h.store.set(ref,{verifiedPublisher:true,publishedAt:'2026-11-29T10:00:00Z',text:'verified'});
 const before={exists:true,ref:{path},data:()=>({text:'verified'})},after={exists:true,data:()=>({text:'forged edit'})};
 await h.exports.captureInstitutionalOption({before,after},{timestamp:'2026-11-29T11:00:00Z'});
 assert.equal(h.store.get(ref).isDeleted,true);assert.equal(h.store.get(ref).text,'verified');
});
test('current endpoint returns latest protected publication, suppresses removals and stale triggers',async()=>{
 const h=harness(),key=await h.exports.institutionalAccount({action:'issue-key'},h.context);
 const s=d=>({exists:!!d,data:()=>d}),f=h.exports.captureInstitutionalStock;
 const publish=(before,after,n)=>f({before:s(before),after:s(after)},{params:{id:'MU'},eventId:'version'+n,timestamp:`2026-11-29T12:00:0${n}.000Z`});
 const first={symbol1:'MU',content:'market first'},next={...first,content:'market latest'};
 await publish(null,first,1);await publish(first,next,3);await publish(first,{...first,content:'stale'},2);
 const req={method:'GET',path:'/v1/signals',headers:{authorization:'Bearer '+key.key},query:{q:'market',symbols:'MU'}};
 let r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,200);assert.equal(r.body.data.length,1);assert.equal(r.body.data[0].research,'market latest');
 await publish(next,null,4);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.body.data.length,0);
 await publish(null,first,1);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.body.data.length,0);
 h.setPaid(false);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,403);
 h.setPaid(true);await h.exports.institutionalAccount({action:'revoke-key',keyId:key.id},h.context);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,401);
});
test('current endpoint keeps subscription floor and pending category protection',async()=>{
 const h=harness(),key=await h.exports.institutionalAccount({action:'issue-key'},h.context);
 h.store.set(core.ROOT+'/organizations/firm',{customerId:'cus_firm',fromSequence:10});
 h.store.set(core.ROOT+'/signals/old',{sequence:2,signal:{id:'old',category:'stock_research',symbols:['MU']}});
 const req={method:'GET',path:'/v1/signals',headers:{authorization:'Bearer '+key.key},query:{}};
 let r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.body.data.length,0);assert.equal(r.body.next_cursor,'10');
 for(const query of [{after:'0'},{categories:'long_option'},{q:[]}]){r=res();await h.exports.institutionalSignalsApi({...req,query},r);assert.equal(r.code,400);}
});
test('paid fixture creates hashed key, resumes feed, loses access on nonpayment and revocation',async()=>{const h=harness(),key=await h.exports.institutionalAccount({action:'issue-key'},h.context);assert(!JSON.stringify([...h.store]).includes(key.key));h.store.set(core.ROOT+'/events/0001',{sequence:1,cursor:'1',id:'event1',type:'signal.created'});let r=res();const req={method:'GET',path:'/v1/events',headers:{authorization:'Bearer '+key.key},query:{}};await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,200);assert.equal(r.body.next_cursor,'1');r=res();await h.exports.institutionalSignalsApi({...req,query:{after:'1'}},r);assert.equal(r.body.data.length,0);h.setPaid(false);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,403);await h.exports.institutionalAccount({action:'revoke-key',keyId:key.id},h.context);h.setPaid(true);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,401)});
test('another account cannot revoke a firm key',async()=>{const h=harness(),k=await h.exports.institutionalAccount({action:'issue-key'},h.context);await assert.rejects(h.exports.institutionalAccount({action:'revoke-key',keyId:k.id},{auth:{uid:'other',token:{}}}),e=>e.code==='permission-denied')});
test('capture deduplicates retries and records revisions and removals',async()=>{const h=harness(),f=h.exports.captureInstitutionalStock;const s=d=>({exists:!!d,data:()=>d}),d={symbol1:'MU',content:'first'},ctx={params:{id:'example'},eventId:'e1',timestamp:new Date().toISOString()};await f({before:s(null),after:s(d)},ctx);await f({before:s(null),after:s(d)},ctx);await f({before:s(d),after:s({...d,content:'updated'})},{...ctx,eventId:'e2'});await f({before:s(d),after:s(null)},{...ctx,eventId:'e3'});const events=[...h.store].filter(([k])=>k.includes('/events/')).map(([,v])=>v);assert.deepEqual(events.map(e=>e.type),['signal.created','signal.updated','signal.removed']);assert.equal(h.store.get(core.ROOT).sequence,3);assert.equal(events[2].signal.research,undefined)});
test('paid client filters independently, catalog is authenticated and pending types are explicit',async()=>{const h=harness(),key=await h.exports.institutionalAccount({action:'issue-key'},h.context),req={method:'GET',path:'/v1/events',headers:{authorization:'Bearer '+key.key},query:{categories:'ultra_option'}};for(const [i,category] of ['stock_research','ultra_option','rumor'].entries())h.store.set(core.ROOT+'/events/'+i,{id:String(i+1),sequence:i+1,cursor:String(i+1),signal:{category,symbols:['MU']}});let r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,200);assert.equal(r.body.data.length,1);assert.equal(r.body.next_cursor,'3');r=res();await h.exports.institutionalSignalsApi({...req,path:'/v1/catalog',query:{}},r);assert.equal(r.code,200);assert(r.body.categories.some(x=>x.id==='long_option'&&x.status==='pending'));r=res();await h.exports.institutionalSignalsApi({...req,query:{categories:'long_option'}},r);assert.equal(r.code,400);h.setPaid(false);r=res();await h.exports.institutionalSignalsApi({...req,path:'/v1/catalog'},r);assert.equal(r.code,403);});
test('earnings fan-out retries remain idempotent over multiple batches',async()=>{const h=harness(),values=Object.fromEntries(Array.from({length:200},(_,i)=>['S'+i,i]));const ctx={params:{},eventId:'earn1',timestamp:new Date().toISOString()},change={before:{exists:false},after:{exists:true,data:()=>({aiEarnings:JSON.stringify(values),dateUnix:1700000000})}};await h.exports.captureInstitutionalEarnings(change,ctx);await h.exports.captureInstitutionalEarnings(change,ctx);assert.equal(h.store.get(core.ROOT).sequence,200);assert.equal([...h.store.keys()].filter(x=>x.includes('/events/')).length,200);});
test('calendar requires the same paid access as signals',async()=>{const h=harness();const key=await h.exports.institutionalAccount({action:'issue-key'},h.context);const req={method:'GET',path:'/v1/calendar',headers:{authorization:'Bearer '+key.key},query:{category:'indices'}};let r=res();await h.exports.institutionalSignalsApi({...req,headers:{}},r);assert.equal(r.code,401);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,200);assert(r.body.data.length>0);h.setPaid(false);r=res();await h.exports.institutionalSignalsApi(req,r);assert.equal(r.code,403);});
