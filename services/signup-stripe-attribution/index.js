'use strict';
const functions=require('firebase-functions/v1'),admin=require('firebase-admin');
admin.initializeApp();const db=admin.firestore();
const {syncCustomerAttribution,acquisitionChanged}=require('./core');
async function request(path,fields){
 const body=fields?new URLSearchParams(Object.entries(fields).flatMap(([k,v])=>k==='metadata'?Object.entries(v).map(([m,n])=>['metadata['+m+']',n]):[[k,v]])):undefined;
 const r=await fetch('https://api.stripe.com/v1/customers/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+process.env.STRIPE_API_KEY,...(body?{'Content-Type':'application/x-www-form-urlencoded'}:{})},body,signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Stripe attribution request failed: '+r.status);
 return r.json();
}
const stripe={get:id=>request(id),update:(id,fields)=>request(id,fields)};
const handler=(kind)=>async(change,context)=>{
 if(!change.after.exists)return;
 const before=change.before.data()||{},after=change.after.data()||{};
 if(kind==='customer'&&before.stripeId===after.stripeId)return;
 if(kind==='acquisition'&&change.before.exists&&!acquisitionChanged(before,after))return;
 await syncCustomerAttribution({db,stripe,uid:context.params.uid});
};
const runtime=functions.runWith({secrets:['STRIPE_API_KEY'],timeoutSeconds:60,memory:'256MB',maxInstances:3,failurePolicy:true});
exports.syncSignupStripeAttribution=runtime.firestore.document('accountAcquisition/{uid}').onWrite(handler('acquisition'));
exports.syncCreatedStripeAttribution=runtime.firestore.document('customers/{uid}').onWrite(handler('customer'));
