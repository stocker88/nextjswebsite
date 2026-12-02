import {analyticsExcluded} from './analytics-preferences';
const KEY='stocker.billing-origin.v1';
export function billingPage(value:string):string {
 if(!value)return '';
 try{const u=new URL(value,location.origin);if(u.origin!==location.origin)return '';const path=u.pathname.replace(/^\/(en|fr|de|es|it|pt|ar|hi|ja|ko|zh)(?=\/|$)/,'').replace(/^\/+|\/+$/g,'');return /^(account|login|signup|continue|membership)(\/|$)/.test(path)?'':path||'home';}catch{return '';}
}
export function rememberBillingOrigin(clicked=false){
 if(analyticsExcluded())return;
 try{const old=JSON.parse(sessionStorage.getItem(KEY)||'null');if(!clicked&&old&&Date.now()-old.at<86400000)return;const page=billingPage(location.href)||billingPage(document.referrer);if(page)sessionStorage.setItem(KEY,JSON.stringify({page,at:Date.now()}));}catch{}
}
export async function billingAttribution():Promise<{originPage?:string;visitCountry?:string}>{
 if(analyticsExcluded())return {};
 rememberBillingOrigin();let originPage='';
 try{originPage=JSON.parse(sessionStorage.getItem(KEY)||'null')?.page||'';}catch{}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1200);
 try{const r=await fetch('/cdn-cgi/trace',{signal:controller.signal,cache:'no-store'});const body=r.ok?await r.text():'';const country=body.match(/^loc=([A-Z]{2})$/m)?.[1];return {...(originPage?{originPage}:{}),...(country&&!['XX','T1'].includes(country)?{visitCountry:country}:{})};}catch{return originPage?{originPage}:{};}finally{clearTimeout(timer);}
}
