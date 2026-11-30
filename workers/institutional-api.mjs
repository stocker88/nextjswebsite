const UPSTREAM='https://us-central1-stocker-fcda2.cloudfunctions.net/institutionalSignalsApi';
const PREFIX='/institutional-api';
const routes=new Set(['/v1/events','/v1/signals','/v1/catalog','/v1/calendar']);
const json=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(!url.pathname.startsWith(PREFIX+'/v1/'))return env.ASSETS.fetch(request);
  const path=url.pathname.slice(PREFIX.length).replace(/\/$/,'');
  if(!routes.has(path))return json('not_found',404);
  if(request.method!=='GET')return json('method_not_allowed',405);
  // Fixed destination and explicit header allowlist: no caller-controlled proxying,
  // website cookies, or authorization redirects. Billing stays enforced upstream.
  const auth=request.headers.get('Authorization')||'';
  if(!/^Bearer stbn_live_[a-f0-9]{64}$/.test(auth))return json('invalid_api_key',401);
  try{
   const response=await fetch(UPSTREAM+path+url.search,{method:'GET',headers:{Authorization:auth,Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(30000),cf:{cacheTtl:0,cacheEverything:false}});
   if(response.status>=300&&response.status<400)return json('service_unavailable',502);
   if(!(response.headers.get('Content-Type')||'').includes('application/json'))return json('service_unavailable',502);
   const headers=new Headers({'Content-Type':'application/json','Cache-Control':'no-store','CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   const retry=response.headers.get('Retry-After');if(retry)headers.set('Retry-After',retry);
   return new Response(response.body,{status:response.status,headers});
  }catch{return json('service_unavailable',503)}
 }
};
