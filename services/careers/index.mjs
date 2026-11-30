import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getStorage} from 'firebase-admin/storage';
import {onRequest} from 'firebase-functions/v2/https';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {defineSecret} from 'firebase-functions/params';
import {timingSafeEqual} from 'node:crypto';
import intake from './worker.mjs';
import {createRepository,createFiles} from './firestore-repository.mjs';
const app=initializeApp();
const device=defineSecret('CAREERS_DEVICE_SECRET'),turnstile=defineSecret('CAREERS_TURNSTILE_SECRET'),proxy=defineSecret('CAREERS_PROXY_SECRET');
function storage(){
 const database=process.env.CAREERS_DATABASE||'careers-private',bucket=process.env.CAREERS_BUCKET;
 if(database==='(default)'||!bucket||!bucket.includes('careers-private'))throw Error('Private careers resources must be configured.');
 return {APPLICATIONS_REPOSITORY:createRepository(getFirestore(app,database)),APPLICATIONS_FILES:createFiles(getStorage(app).bucket(bucket))};
}
function sameSecret(a,b){const aa=Buffer.from(a||''),bb=Buffer.from(b||'');return bb.length>=32&&aa.length===bb.length&&timingSafeEqual(aa,bb);}
export const careersIntake=onRequest({region:'us-central1',memory:'256MiB',timeoutSeconds:60,maxInstances:10,serviceAccount:'careers-intake@stocker-fcda2.iam.gserviceaccount.com',secrets:[device,turnstile,proxy]},async(req,res)=>{
 res.set('Cache-Control','no-store');
 if(!sameSecret(req.get('x-careers-proxy-secret'),proxy.value())){res.status(403).json({error:'Use the official application form.'});return;}
 const path=req.path.replace(/\/$/,'');
 if(!['/config','/device','/submit'].includes(path)){res.status(404).json({error:'Not found.'});return;}
 try{
  const headers=new Headers();for(const name of ['authorization','cookie','content-type','idempotency-key','origin','sec-fetch-site'])if(req.get(name))headers.set(name,req.get(name));
  headers.set('cf-connecting-ip',req.get('x-careers-client-ip')||'unknown');
  const request=new Request('https://www.stockstobuynow.ai/company/careers/api'+path,{method:req.method,headers,...(req.method==='POST'?{body:req.rawBody}:{} )});
  const privateStorage=storage();
  if(path==='/config'){await privateStorage.APPLICATIONS_REPOSITORY.ready();await privateStorage.APPLICATIONS_FILES.ready();}
  const response=await intake.fetch(request,{...privateStorage,APPLICATIONS_ENABLED:process.env.APPLICATIONS_ENABLED||'false',TURNSTILE_SITE_KEY:process.env.TURNSTILE_SITE_KEY||'',DEVICE_SECRET:device.value(),TURNSTILE_SECRET:turnstile.value()});
  response.headers.forEach((v,k)=>res.set(k,v));res.status(response.status).send(Buffer.from(await response.arrayBuffer()));
 }catch{res.status(503).json({error:'Applications are not available yet. Please try again later.'});}
});
export const careersRetention=onSchedule({schedule:'0 3 * * *',timeZone:'UTC',region:'us-central1',timeoutSeconds:540,serviceAccount:'careers-intake@stocker-fcda2.iam.gserviceaccount.com'},async()=>{const env=storage();await env.APPLICATIONS_REPOSITORY.cleanup(env.APPLICATIONS_FILES);});
