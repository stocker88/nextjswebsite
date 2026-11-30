import {Rejection} from './validation.mjs';
const enc=new TextEncoder();
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export async function digest(value){return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof value==='string'?enc.encode(value):value)));}
async function hmac(secret){return crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
export async function deviceCookie(raw,secret){
 if(!secret||secret.length<32)throw new Rejection('Applications are not available yet.',503);
 if(raw){try{const [id,sig]=raw.split('.');if(/^[a-f0-9-]{36}$/.test(id)&&await crypto.subtle.verify('HMAC',await hmac(secret),decode(sig),enc.encode(id)))return {id,value:raw};}catch{}}
 const id=crypto.randomUUID(),sig=b64url(new Uint8Array(await crypto.subtle.sign('HMAC',await hmac(secret),enc.encode(id))));return {id,value:id+'.'+sig};
}
let cache;
export async function verifyIdentity(request,project='stocker-fcda2'){
 const token=request.headers.get('Authorization')?.match(/^Bearer ([\w.-]{20,8000})$/)?.[1];
 if(!token)throw new Rejection('Sign in to submit your application.',401);
 try{
  const [h,p,s]=token.split('.'),head=JSON.parse(new TextDecoder().decode(decode(h))),claims=JSON.parse(new TextDecoder().decode(decode(p))),now=Date.now()/1000;
  if(head.alg!=='RS256'||typeof head.kid!=='string'||claims.aud!==project||claims.iss!==`https://securetoken.google.com/${project}`||!(claims.exp>now)||!(claims.iat<=now+60)||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>128||claims.email_verified!==true||typeof claims.email!=='string')throw Error();
  if(!cache||cache.until<Date.now()){const r=await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();cache={keys:(await r.json()).keys,until:Date.now()+300000};}
  const jwk=cache.keys.find(k=>k.kid===head.kid);if(!jwk)throw Error();
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),enc.encode(h+'.'+p)))throw Error();
  return {uid:claims.sub,email:claims.email.toLowerCase()};
 }catch{throw new Rejection('Sign in with a verified email address, then try again.',401);}
}
