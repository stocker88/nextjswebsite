import roles from './roles.mjs';
import {validateApplication,validatePdf,Rejection,MAX_PDF} from './validation.mjs';
import {verifyIdentity,deviceCookie,digest} from './auth.mjs';
const PREFIX='/company/careers/api';
const json=(data,status=200,extra={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...extra}});
async function limitedBody(req){const reader=req.body?.getReader();if(!reader)throw new Rejection('Missing application.');let size=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_PDF+150000){await reader.cancel();throw new Rejection('Application exceeds the upload limit.',413);}chunks.push(value);}return new Blob(chunks);}
async function rateLimit(env,ip){const minute=Math.floor(Date.now()/60000),key=await digest(env.DEVICE_SECRET+':'+ip+':'+minute);if(await env.APPLICATIONS_REPOSITORY.rateLimit(key,Date.now()+3600000)>30)throw new Rejection('Too many requests. Please try again later.',429);}
export async function handle(request,env){
 const url=new URL(request.url),path=url.pathname.replace(/\/$/,'');
 if(!path.startsWith(PREFIX))return env.ASSETS.fetch(request);
 if(path===PREFIX+'/config'&&request.method==='GET')return json({enabled:env.APPLICATIONS_ENABLED==='true'&&!!env.APPLICATIONS_REPOSITORY&&!!env.APPLICATIONS_FILES&&!!env.DEVICE_SECRET&&!!env.TURNSTILE_SECRET&&!!env.TURNSTILE_SITE_KEY,siteKey:env.TURNSTILE_SITE_KEY||''});
 if(!env.APPLICATIONS_REPOSITORY||!env.APPLICATIONS_FILES||!env.DEVICE_SECRET||!env.TURNSTILE_SECRET||env.APPLICATIONS_ENABLED!=='true')throw new Rejection('Applications are not available yet. Please try again later.',503);
 const allowed=(env.ALLOWED_ORIGINS||'https://www.stockstobuynow.ai').split(',');
 if(!allowed.includes(url.origin))throw new Rejection('Unsupported application address.',403);
 if(request.method!=='POST')return json({error:'Not found.'},404);
 if(request.headers.get('Origin')!==url.origin||request.headers.get('Sec-Fetch-Site')==='cross-site')throw new Rejection('Open this form on the official website.',403);
 await rateLimit(env,request.headers.get('CF-Connecting-IP')||'unknown');
 const cookieName='__Host-stbn-careers-device';
 const existing=request.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 const device=await deviceCookie(existing,env.DEVICE_SECRET);
 const cookie=`${cookieName}=${device.value}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=31536000`;
 if(path===PREFIX+'/device')return json({ready:true},200,{'Set-Cookie':cookie});
 if(path!==PREFIX+'/submit')return json({error:'Not found.'},404);
 if(!existing||device.value!==existing)return json({error:'Refresh the form to enable its device check.'},403,{'Set-Cookie':cookie});
 const user=await verifyIdentity(request);
 const submissionId=request.headers.get('Idempotency-Key');if(!/^[a-f0-9-]{36}$/.test(submissionId||''))throw new Rejection('Refresh the application and try again.');
 const previous=await env.APPLICATIONS_REPOSITORY.find(submissionId);
 if(previous){if(previous.user_id!==user.uid)throw new Rejection('Invalid application reference.',409);if(previous.status!=='received')throw new Rejection('This application is still processing. Try again shortly.',409);return json({id:previous.id,status:'received'});}
 if(!request.headers.get('Content-Type')?.startsWith('multipart/form-data;'))throw new Rejection('Invalid upload format.');
 const body=await limitedBody(request),form=await new Response(body,{headers:{'Content-Type':request.headers.get('Content-Type')}}).formData();
 const token=form.get('turnstile');if(typeof token!=='string'||token.length>2048||!token)throw new Rejection('Complete the security check.');
 const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token,remoteip:request.headers.get('CF-Connecting-IP')||''}),signal:AbortSignal.timeout(10000)});
 if(!verify.ok)throw new Rejection('Security check unavailable. Please try again.',503);
 const result=await verify.json();if(!result.success||result.hostname!==url.hostname||result.action!=='careers_apply')throw new Rejection('Security check expired. Please complete it again.',403);
 let raw;try{const v=form.get('application');if(typeof v!=='string'||v.length>40000)throw Error();raw=JSON.parse(v);}catch{throw new Rejection('Invalid application details.');}
 const data=validateApplication(raw,roles),file=form.get('resume');if(!file||typeof file==='string')throw new Rejection('Attach your PDF résumé.');
 const bytes=new Uint8Array(await file.arrayBuffer());validatePdf(bytes,file.name,file.type);
 const now=Date.now(),month=new Date(now).toISOString().slice(0,7),key='quarantine/'+submissionId+'/resume.pdf',hash=await digest(bytes),deviceHash=await digest(env.DEVICE_SECRET+':device:'+device.id);
 await env.APPLICATIONS_REPOSITORY.reserve({id:submissionId,user_id:user.uid,email:user.email,device_hash:deviceHash,month,role:data.role,application:data,resume_key:key,resume_sha256:hash,resume_size:bytes.length,created_at:now,expires_at:now+180*86400000});
 try{
  await env.APPLICATIONS_FILES.put(key,bytes,{httpMetadata:{contentType:'application/pdf',contentDisposition:'attachment; filename="resume.pdf"'},customMetadata:{scanStatus:'quarantined',sha256:hash}});
  await env.APPLICATIONS_REPOSITORY.complete(submissionId);
 }catch(e){try{await env.APPLICATIONS_FILES.delete(key);await env.APPLICATIONS_REPOSITORY.rollback(submissionId);}catch{}throw new Rejection('We could not save your application. Please retry.',503);}
 return json({id:submissionId,status:'received'},201);
}
export default {
 async fetch(request,env){try{return await handle(request,env);}catch(e){return json({error:e instanceof Rejection?e.message:'We could not process the application. Please try again.'},e instanceof Rejection?e.status:503);}},
 async scheduled(event,env){await env.APPLICATIONS_REPOSITORY.cleanup(env.APPLICATIONS_FILES);}
};
