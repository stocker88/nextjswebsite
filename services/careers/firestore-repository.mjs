import {digest} from './auth.mjs';
import {Rejection} from './validation.mjs';
// Inject Admin Firestore; never expose this repository through client SDKs.
export function createRepository(db){
 const apps=db.collection('applications'),quotas=db.collection('applicationQuotas'),limits=db.collection('requestLimits');
 async function quotaRefs(row){return [quotas.doc(await digest('account:'+row.user_id+':'+row.month)),quotas.doc(await digest('device:'+row.device_hash+':'+row.month))];}
 async function remove(id,refund=false){
  await db.runTransaction(async tx=>{const ref=apps.doc(id),snap=await tx.get(ref);if(!snap.exists)return;const row=snap.data();
   if(refund&&row.status!=='receiving')return;
   if(refund){const refs=await quotaRefs(row),states=await Promise.all(refs.map(r=>tx.get(r)));states.forEach((q,i)=>{const d=q.data();if(d){const ids={...d.submissions};delete ids[id];tx.set(refs[i],{...d,submissions:ids});}});}
   tx.delete(ref);
  });
 }
 return {
  async ready(){await apps.doc('_access_probe').get();},
  async find(id){const s=await apps.doc(id).get();return s.exists?s.data():null;},
  async rateLimit(key,expires){return db.runTransaction(async tx=>{const ref=limits.doc(key),s=await tx.get(ref),hits=(s.data()?.hits||0)+1;tx.set(ref,{hits,expires_at:expires});return hits;});},
  async reserve(row){
   const refs=await quotaRefs(row),ref=apps.doc(row.id);
   await db.runTransaction(async tx=>{
    const [existing,...states]=await Promise.all([tx.get(ref),...refs.map(r=>tx.get(r))]);
    if(existing.exists)throw new Rejection('This application is already processing. Try again shortly.',409);
    const values=states.map(s=>s.data()?.submissions||{});
    if(values.some(v=>Object.keys(v).length>=3))throw new Rejection('You can submit up to 3 applications per calendar month.',429);
    if(Object.values(values[0]).includes(row.role))throw new Rejection('You already applied for this role this month.',409);
    tx.create(ref,{...row,status:'receiving',scan_status:'quarantined'});
    refs.forEach((r,i)=>tx.set(r,{submissions:{...values[i],[row.id]:row.role},expires_at:row.expires_at}));
   });
  },
  async complete(id){await apps.doc(id).update({status:'received'});},
  rollback:id=>remove(id,true),
  async cleanup(files){
   const now=Date.now(),expired=await apps.where('expires_at','<',now).limit(100).get();
   // Single-field query avoids introducing a production composite-index dependency.
   const incomplete=await apps.where('status','==','receiving').limit(100).get();
   const targets=new Map(expired.docs.map(d=>[d.id,d]));
   incomplete.docs.filter(d=>d.data().created_at<now-86400000).forEach(d=>targets.set(d.id,d));
   for(const [id,doc] of targets){await files.delete(doc.data().resume_key);await remove(id,doc.data().status==='receiving');}
   for(const collection of [limits,quotas]){const stale=await collection.where('expires_at','<',now).limit(400).get();if(stale.empty)continue;const batch=db.batch();stale.docs.forEach(d=>batch.delete(d.ref));await batch.commit();}
  }
 };
}
export function createFiles(bucket){return {
 async ready(){await bucket.file('quarantine/_access_probe').exists();},
 async put(key,bytes,options){await bucket.file(key).save(Buffer.from(bytes),{resumable:false,validation:'crc32c',preconditionOpts:{ifGenerationMatch:0},metadata:{contentType:'application/pdf',contentDisposition:'attachment; filename="resume.pdf"',cacheControl:'private, no-store',metadata:options.customMetadata}});},
 async delete(key){await bucket.file(key).delete({ignoreNotFound:true});}
};}
