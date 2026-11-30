import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {createRepository,createFiles} from '../firestore-repository.mjs';
const enabled=!!process.env.FIRESTORE_EMULATOR_HOST;
test('Firestore transactions preserve quotas, structured records and private reads', {skip:!enabled},async()=>{
 assert.match(process.env.FIRESTORE_EMULATOR_HOST,/^(127\.0\.0\.1|localhost):/);
 const project='demo-careers-private',app=initializeApp({projectId:project},crypto.randomUUID()),db=getFirestore(app),repo=createRepository(db),run=crypto.randomUUID();
 const row=(i,extra={})=>({id:run+'-'+i,user_id:run,device_hash:run,month:'2026-11',role:'role-'+i,email:'synthetic@example.test',application:{firstName:'Synthetic'},resume_key:'quarantine/'+run+'/'+i+'.pdf',created_at:Date.now(),expires_at:Date.now()+86400000,...extra});
 try{
  const attempts=await Promise.allSettled(Array.from({length:6},(_,i)=>repo.reserve(row(i))));
  assert.equal(attempts.filter(r=>r.status==='fulfilled').length,3);
  assert.ok(attempts.filter(r=>r.status==='rejected').every(r=>r.reason.status===429));
  const index=attempts.findIndex(r=>r.status==='fulfilled'),id=row(index).id;
  assert.equal((await repo.find(id)).scan_status,'quarantined');
  assert.equal((await repo.find(id)).application.firstName,'Synthetic');
  await repo.complete(id);assert.equal((await repo.find(id)).status,'received');
  await assert.rejects(()=>repo.reserve(row(9,{device_hash:'reset-browser'})),e=>e.status===429);
  await assert.rejects(()=>repo.reserve(row(10,{user_id:'another-account'})),e=>e.status===429);
  await repo.reserve(row(11,{month:'2026-12'}));
  await assert.rejects(()=>repo.reserve(row(12,{month:'2026-12',role:'role-11'})),e=>e.status===409);
  await repo.rollback(row(11).id);await repo.reserve(row(13,{month:'2026-12',role:'role-11'}));
  const response=await fetch('http://'+process.env.FIRESTORE_EMULATOR_HOST+'/v1/projects/'+project+'/databases/(default)/documents/applications/'+id);
  assert.equal(response.status,403);
  const deleted=[];await repo.reserve(row(14,{user_id:run+'expired',device_hash:run+'expired',expires_at:0}));
  await repo.cleanup({delete:async key=>deleted.push(key)});
  assert.equal(await repo.find(row(14).id),null);assert.ok(deleted.includes(row(14).resume_key));
 }finally{await db.terminate();await deleteApp(app);}
});
test('Storage writes are private quarantined objects without download tokens',async()=>{
 let saved;const files=createFiles({file:key=>({save:async(bytes,options)=>saved={key,bytes,options},delete:async()=>{}})});
 await files.put('quarantine/test/resume.pdf',new Uint8Array([1,2]),{customMetadata:{scanStatus:'quarantined'}});
 assert.equal(saved.options.preconditionOpts.ifGenerationMatch,0);
 assert.equal(saved.options.metadata.cacheControl,'private, no-store');
 assert.equal(saved.options.metadata.metadata.scanStatus,'quarantined');
 assert.equal(saved.options.metadata.metadata.firebaseStorageDownloadTokens,undefined);
});
