'use strict';
const {customerAttribution}=require('./customerAttribution');
const functions=require('firebase-functions'),admin=require('firebase-admin');
admin.initializeApp();const db=admin.firestore();
const {ROOT,POLICY,sha,canonical,project,cursor,paidSubscription,newKey,limit}=require('./core');
const catalog=require('./stripe-catalog.json');
const {CATALOG,changes,filters,pageEvents}=require('./feeds');
const {calendar}=require('./calendar');
const {searchQuery,pageSignals}=require('./signals');
const root=db.doc(ROOT),site='https://www.stockstobuynow.ai',endpoint='/institutional-api/';
const fail=(code,message)=>{throw new functions.https.HttpsError(code,message)};
async function stripe(path,method='GET',fields,idem){
 const form=new URLSearchParams(fields||{});
 const response=await fetch('https://api.stripe.com/v1/'+path,{method,headers:{Authorization:'Bearer '+process.env.INSTITUTIONAL_STRIPE_KEY,'Stripe-Version':'2023-10-16',...(method==='GET'?{}:{'Content-Type':'application/x-www-form-urlencoded'}),...(idem?{'Idempotency-Key':idem}:{})},...(method==='GET'?{}:{body:form}),signal:AbortSignal.timeout(15000)});
 const json=await response.json();if(!response.ok)throw Object.assign(new Error('Billing verification is temporarily unavailable.'),{status:503});return json;
}
async function getOrg(uid){return (await root.collection('organizations').doc(uid).get()).data();}
async function verified(uid,org){
 if(!org?.customerId||org.disabled)return null;
 const customer=await stripe('customers/'+org.customerId);
 if(customer.deleted||customer.metadata?.institutional_uid!==uid)return null;
 const subscriptions=await stripe('subscriptions?'+new URLSearchParams({customer:org.customerId,status:'all',limit:'100','expand[]':'data.latest_invoice'}));
 return subscriptions.data.find(s=>paidSubscription(s,{priceId:catalog.id,customerId:org.customerId,uid}))||null;
}
async function capture(collection,change,context){
 const delta=changes(collection,context.params.id||'current',change.before.exists?change.before.data():null,change.after.exists?change.after.data():null);
 // Bound each transaction below Firestore's write limit. Receipt IDs make retries safe.
 for(let offset=0;offset<delta.length;offset+=150){
  const chunk=delta.slice(offset,offset+150),receiptId=sha(collection+'/'+(context.params.id||'current')+'\n'+context.eventId+'\n'+offset),receiptRef=root.collection('receipts').doc(receiptId);
  await db.runTransaction(async tx=>{
   const [config,receipt]=await Promise.all([tx.get(root),tx.get(receiptRef)]);
   if(receipt.exists||config.data()?.enabled!==true)return;
   // Read before writing: protect current state against delayed trigger retries.
   const currentRefs=chunk.map(({before,after})=>root.collection('signals').doc(sha((after||before).id)));
   const current=await Promise.all(currentRefs.map(ref=>tx.get(ref)));
   let seq=config.data()?.sequence||0;
   let itemIndex=0;
   for(const {before,after} of chunk){
    seq++;if(!Number.isSafeInteger(seq))throw Error('Sequence capacity exceeded');
    const original=after||before;
    const signal=after||{id:before.id,asset_class:before.asset_class,category:before.category,group:before.group,symbols:before.symbols};
    const event={schema_version:'1',id:sha(receiptId+'\n'+original.id),cursor:String(seq),type:!before?'signal.created':!after?'signal.removed':'signal.updated',occurred_at:context.timestamp,captured_at:new Date().toISOString(),categories:[...new Set([before?.category,after?.category].filter(Boolean))],symbols:[...new Set([...(before?.symbols||[]),...(after?.symbols||[])])],signal,sequence:seq};
    tx.create(root.collection('events').doc(String(seq).padStart(16,'0')),event);
    const previous=current[itemIndex].data();
    if(!previous||Date.parse(context.timestamp)>Date.parse(previous.occurred_at)){
     tx.set(currentRefs[itemIndex],{sequence:seq,occurred_at:context.timestamp,removed:!after,signal});
    }
    itemIndex++;
   }
   tx.create(receiptRef,{sequence:seq});tx.set(root,{sequence:seq},{merge:true});
  });
 }
}
const trigger=(source,path=source+'/{id}')=>functions.runWith({timeoutSeconds:540,memory:'512MB',maxInstances:3,failurePolicy:true}).firestore.document(path).onWrite((change,context)=>capture(source,change,context));
exports.captureInstitutionalIndex=trigger('indexCandidates','indexcandidatesposts/{id}');
exports.captureInstitutionalStock=trigger('stocksToBuyAnalyst');
// Legacy community sources remain rejected, including forged admin author labels.
async function invalidatePublisher(change,context){
 if(!change.before.exists)return;
 const before=change.before.data(),after=change.after.exists?change.after.data():null;
 const keys=['text','title','symbols','symbol1','stock_id','optionSignal','isDeleted','isDraft','status','author_user_id','user_id'];
 if(after&&keys.every(k=>canonical(before[k]??null)===canonical(after[k]??null)))return;
 const path=change.before.ref.path,ref=root.collection('publishers').doc(sha(path));
 await db.runTransaction(async tx=>{const d=(await tx.get(ref)).data();
  if(!d||Date.parse(context.timestamp)<Date.parse(d.publishedAt))return;
  tx.set(ref,{...d,isDeleted:true,withdrawalReason:after?'source_changed_requires_verified_republication':'source_removed'});
 });
}
const invalidation=path=>functions.runWith({timeoutSeconds:60,memory:'256MB',maxInstances:3,failurePolicy:true}).firestore.document(path).onWrite(invalidatePublisher);
exports.captureInstitutionalOption=invalidation('posts/{id}');
exports.invalidateInstitutionalOptionPost=invalidation('insightOptions/{id}');
exports.invalidateInstitutionalReply=invalidation('posts/{postId}/comments/{id}');
exports.invalidateInstitutionalOptionReply=invalidation('insightOptions/{postId}/comments/{id}');
exports.captureInstitutionalOptionFeed=trigger('posts_options');
exports.captureInstitutionalUltra=trigger('ultra');
exports.captureInstitutionalSmartMoney=trigger('smartMoney','adminMarketRecaps/smartMoney/articles/{id}');
exports.captureInstitutionalEarnings=trigger('earnings','adminSignalSources/earningsPrediction/snapshots/lastGood');
exports.captureInstitutionalUnusual=trigger('unusual','optionsActivity/intelligence');
exports.captureInstitutionalPublisher=trigger('publisher',ROOT+'/publishers/{id}');
// Enabled only after rumor writes are restricted in deployed rules. The mirror is
// server-only; never ingest old, queued events from the formerly writable source.
exports.mirrorInstitutionalRumor=functions.runWith({timeoutSeconds:60,memory:'256MB',maxInstances:3,failurePolicy:true}).firestore.document('rumors/{id}').onWrite(async(change,context)=>{
 const target=root.collection('publishers').doc(sha('rumors/'+context.params.id));
 await db.runTransaction(async tx=>{
  const [config,existing]=await Promise.all([tx.get(root),tx.get(target)]);
  const cutoff=config.data()?.rumorTrustedAfter;
  if(!cutoff||Date.parse(context.timestamp)<=Date.parse(cutoff))return;
  const old=existing.data();if(old&&Date.parse(context.timestamp)<=Date.parse(old.sourceEventAt))return;
  const d=change.after.exists?change.after.data():null;
  if(!d||d.isDeleted===true||d.isDraft===true||d.status==='draft'){
   tx.set(target,{verifiedPublisher:true,publisherUid:'server:rumors',kind:'rumor',isDeleted:true,sourceEventAt:context.timestamp});return;
  }
  const text=v=>typeof v==='string'?v.slice(0,24000):null;
  tx.set(target,{verifiedPublisher:true,publisherUid:'server:rumors',kind:'rumor',sourcePath:'rumors/'+context.params.id,sourceEventAt:context.timestamp,symbols:(Array.isArray(d.tickers)?d.tickers:Array.isArray(d.symbols)?d.symbols:[]).filter(x=>typeof x==='string'),title:text(d.title),text:text(d.text)||text(d.summary)||text(d.title)||'',sourceUrl:text(d.sourceUrl),postId:text(d.ultraPostId),publishedAt:context.timestamp,optionLegs:[]});
 });
});
const runtime={secrets:['firestore-stripe-payments-STRIPE_API_KEY'],timeoutSeconds:60,memory:'256MB',maxInstances:5};
// Deployment binds the existing read/billing secret as INSTITUTIONAL_STRIPE_KEY.
exports.institutionalSignalsApi=functions.runWith(runtime).https.onRequest(async(req,res)=>{
 res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
 if(!['/v1/events','/v1/events/','/v1/signals','/v1/signals/','/v1/catalog','/v1/catalog/','/v1/calendar','/v1/calendar/'].includes(req.path))return res.status(404).json({error:'not_found'});
 try{
  const token=(req.headers.authorization||'').match(/^Bearer (stbn_live_[a-f0-9]{64})$/)?.[1];
  if(!token)return res.status(401).json({error:'invalid_api_key'});
  const keyRef=root.collection('keys').doc(sha(token));let key;
  await db.runTransaction(async tx=>{
   const snap=await tx.get(keyRef);key=snap.data();
   if(!key||key.revokedAt)throw Object.assign(new Error('Invalid API key.'),{status:401});
   const minute=Math.floor(Date.now()/60000),count=key.minute===minute?key.requests||0:0;
   if(count>=120)throw Object.assign(new Error('Rate limit reached.'),{status:429});
   tx.update(keyRef,{minute,requests:count+1,lastUsedAt:Date.now()});
  });
  const config=(await root.get()).data();if(config?.enabled!==true)return res.status(503).json({error:'feed_unavailable'});
  const org=await getOrg(key.uid),subscription=await verified(key.uid,org);
  if(!subscription)return res.status(403).json({error:'active_paid_subscription_required'});
  if(req.path.replace(/\/$/,'')==='/v1/catalog')return res.json({schema_version:'1',categories:CATALOG,delivery:'rest_polling',poll_interval_seconds:5,max_page_size:100});
  if(req.path.replace(/\/$/,'')==='/v1/calendar')return res.json(calendar(req.query));
  const selection=filters(req.query),after=cursor(req.query.after,org.fromSequence||0),count=limit(req.query.limit);
  if(req.path.replace(/\/$/,'')==='/v1/signals'){
   const q=searchQuery(req.query.q);
   const docs=await root.collection('signals').orderBy('sequence').startAfter(after).limit(501).get();
   return res.json(pageSignals(docs.docs.map(doc=>doc.data()),after,count,selection,q));
  }
  // Scan a bounded ordered page so any combination of filters needs no new index.
  const docs=await root.collection('events').orderBy('sequence').startAfter(after).limit(501).get();
  return res.json(pageEvents(docs.docs.map(doc=>doc.data()),after,count,selection));
 }catch(error){if(error.status===429)res.set('Retry-After','60');return res.status(error.status||503).json({error:error.status===400?error.message:error.status===401?'invalid_api_key':error.status===429?'rate_limit_exceeded':'service_unavailable'});}
});
exports.institutionalAccount=functions.runWith(runtime).https.onCall(async(data,context)=>{
 const uid=context.auth?.uid;if(!uid)fail('unauthenticated','Sign in to continue.');
 const action=data?.action;if(!['status','checkout','issue-key','revoke-key','portal'].includes(action))fail('invalid-argument','Choose a valid action.');
 const orgRef=root.collection('organizations').doc(uid);
 await db.runTransaction(async tx=>{const ref=root.collection('accountRateLimits').doc(uid),d=(await tx.get(ref)).data(),minute=Math.floor(Date.now()/60000),count=d?.minute===minute?d.count:0;if(count>=30)fail('resource-exhausted','Too many requests. Please wait a minute.');tx.set(ref,{minute,count:count+1});});
 try{
  let org=await getOrg(uid);
  if(action==='revoke-key'){
   if(typeof data.keyId!=='string'||!/^[a-f0-9]{64}$/.test(data.keyId))fail('invalid-argument','Invalid key.');
   const ref=root.collection('keys').doc(data.keyId);await db.runTransaction(async tx=>{const k=(await tx.get(ref)).data();if(k?.uid!==uid)fail('permission-denied','Key does not belong to this account.');tx.update(ref,{revokedAt:Date.now()});});return {revoked:true};
  }
  if(action==='portal'){if(!org?.customerId)fail('failed-precondition','No billing account exists yet.');const c=await stripe('customers/'+org.customerId);if(c.metadata?.institutional_uid!==uid)fail('permission-denied','Billing account mismatch.');const session=await stripe('billing_portal/sessions','POST',{customer:org.customerId,return_url:site+endpoint});return {url:session.url};}
  if(action==='checkout'){
   if(context.auth.token.email_verified!==true)fail('failed-precondition','Verify your email before purchasing.');
   if(data.acceptedTerms!==true||data.policyVersion!==POLICY)fail('failed-precondition','Review the institutional subscription terms.');
   if(typeof data.organization!=='string'||data.organization.trim().length<2||data.organization.length>200)fail('invalid-argument','Enter your organization name.');
   if(org?.customerId){const subscriptions=await stripe('subscriptions?'+new URLSearchParams({customer:org.customerId,status:'all',limit:'100'}));if(subscriptions.data.some(s=>!['canceled','incomplete_expired'].includes(s.status)))fail('already-exists','Use Manage billing for your existing subscription.');}
   const now=Date.now();
   await db.runTransaction(async tx=>{const d=(await tx.get(orgRef)).data();if((d?.checkoutLeaseUntil||0)>now)fail('aborted','Checkout is already being prepared.');tx.set(orgRef,{checkoutLeaseUntil:now+90000},{merge:true});});
   try{
    org=await getOrg(uid);
    if(org.disabled)fail('permission-denied','This institutional account is disabled. Contact support.');
    if(org.customerId){const current=await stripe('subscriptions?'+new URLSearchParams({customer:org.customerId,status:'all',limit:'100'}));if(current.data.some(s=>!['canceled','incomplete_expired'].includes(s.status)))fail('already-exists','Use Manage billing for your existing subscription.');}
    if(!org.customerId){const c=await stripe('customers','POST',{email:context.auth.token.email||'',name:data.organization.trim(),'metadata[institutional_uid]':uid,'metadata[offering]':'institutional_signals_api_v1'},'institutional-customer-'+sha(uid));await orgRef.set({customerId:c.id,organization:data.organization.trim(),createdAt:now},{merge:true});org=await getOrg(uid);}
    const c=await stripe('customers/'+org.customerId);if(c.metadata?.institutional_uid!==uid)fail('permission-denied','Billing account mismatch.');
    const attribution=await customerAttribution(db,uid,c,data,'institutional-api');
    await stripe('customers/'+org.customerId,'POST',{description:attribution.description,...Object.fromEntries(Object.entries(attribution.metadata||{}).map(([k,v])=>['metadata['+k+']',v]))});
    if(org.checkoutSessionId){const existing=await stripe('checkout/sessions/'+org.checkoutSessionId);if(existing.status==='open'&&existing.client_reference_id===uid)return {url:existing.url};if(existing.status==='complete'&&existing.payment_status!=='paid')fail('failed-precondition','Payment is still processing. Refresh subscription status before retrying.');}
    const config=(await root.get()).data();if(config?.enabled!==true)fail('unavailable','The API feed is not available for new subscriptions yet.');
    const receipt=orgRef.collection('consents').doc();await receipt.create({version:POLICY,acceptedAt:now,uid,organization:data.organization.trim(),amount:10000000,currency:'usd',interval:'month'});
    const session=await stripe('checkout/sessions','POST',{mode:'subscription',customer:org.customerId,client_reference_id:uid,'line_items[0][price]':catalog.id,'line_items[0][quantity]':'1','metadata[institutional_uid]':uid,'metadata[consent_id]':receipt.id,'subscription_data[metadata][institutional_uid]':uid,'subscription_data[metadata][offering]':'institutional_signals_api_v1','billing_address_collection':'required','tax_id_collection[enabled]':'true','customer_update[address]':'auto','customer_update[name]':'auto','payment_method_types[0]':'card','consent_collection[terms_of_service]':'required','custom_text[submit][message]':'US$100,000 billed monthly for Institutional Signals API. Renews monthly until cancelled. Cancel renewal in your API account.','custom_text[terms_of_service_acceptance][message]':'I agree to the [institutional API terms]('+site+endpoint+'#terms), including monthly billing and internal-use licensing.',success_url:site+endpoint+'?checkout=success',cancel_url:site+endpoint+'?checkout=cancelled',expires_at:String(Math.floor(now/1000)+1800)},'institutional-checkout-'+receipt.id);
    await orgRef.set({checkoutSessionId:session.id,fromSequence:org.fromSequence??config.sequence??0},{merge:true});return {url:session.url};
   }finally{await orgRef.set({checkoutLeaseUntil:0},{merge:true});}
  }
  const subscription=await verified(uid,org);
  if(action==='status'){
   const docs=await root.collection('keys').where('uid','==',uid).get();
   return {active:!!subscription,organization:org?.organization||null,renewsAt:subscription?.current_period_end||subscription?.items?.data?.[0]?.current_period_end||null,cancelAtPeriodEnd:!!subscription?.cancel_at_period_end,keys:docs.docs.map(doc=>({id:doc.id,prefix:doc.data().prefix,createdAt:doc.data().createdAt,revoked:!!doc.data().revokedAt})),apiUrl:'https://us-central1-stocker-fcda2.cloudfunctions.net/institutionalSignalsApi/v1/events'};
  }
  if(!subscription)fail('permission-denied','A paid active institutional subscription is required.');
  const key=newKey();await db.runTransaction(async tx=>{const docs=await tx.get(root.collection('keys').where('uid','==',uid));if(docs.docs.filter(d=>!d.data().revokedAt).length>=3)fail('resource-exhausted','Revoke an existing key before creating another.');tx.create(root.collection('keys').doc(key.hash),{uid,prefix:key.prefix,createdAt:Date.now(),revokedAt:null});});return {key:key.secret,id:key.hash,prefix:key.prefix};
 }catch(error){if(error instanceof functions.https.HttpsError)throw error;throw new functions.https.HttpsError('unavailable','The service is temporarily unavailable. Please retry.');}
});
