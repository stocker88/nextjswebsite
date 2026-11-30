import {getSiteAuth} from './site-auth';
export const PUSH_WORKER='/_core-language-assets/desktop-push/sw.js';
export const PUSH_OWNER='stbn.desktopPush.owner.v1';
export const PUSH_GUEST_TOKEN='stbn.push.guestToken.v1';
export function guestPushToken(){let token=localStorage.getItem(PUSH_GUEST_TOKEN);if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem(PUSH_GUEST_TOKEN,token);}return token;}
export async function desktopPushCall<T=Record<string,unknown>>(data:Record<string,unknown>):Promise<T>{
 const auth=await getSiteAuth();
 const {getFunctions,httpsCallable}=await import('firebase/functions');
 const savedGuestToken=data.action==='open'?localStorage.getItem(PUSH_GUEST_TOKEN):null;
 const payload=['enable','disable','claim'].includes(String(data.action))?{...data,guestToken:guestPushToken()}:savedGuestToken?{...data,guestToken:savedGuestToken}:data;
 return (await httpsCallable<Record<string,unknown>,T>(getFunctions(auth.app),'desktopPush')(payload)).data;
}
export function desktopPushSupported(){return typeof window!=='undefined'&&window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;}
export function needsHomeScreenPush(){
 if(typeof window==='undefined')return false;
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const standalone=window.matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true;
 return ios&&!standalone;
}
export async function pushRegistration(){
 const r=await navigator.serviceWorker.register(PUSH_WORKER);
 if(!r.active)await new Promise<void>((resolve,reject)=>{
  const worker=r.installing||r.waiting;if(!worker){reject(new Error('Browser notifications could not start.'));return;}
  const timer=setTimeout(()=>reject(new Error('Browser notifications timed out.')),15000);
  const check=()=>{if(worker.state==='activated'){clearTimeout(timer);resolve();}else if(worker.state==='redundant'){clearTimeout(timer);reject(new Error('Browser notifications could not start.'));}};
  worker.addEventListener('statechange',check);check();
 });
 return r;
}
export async function stopDesktopPush(){
 const r=await navigator.serviceWorker.getRegistration(PUSH_WORKER),sub=await r?.pushManager.getSubscription();
 if(sub){try{await desktopPushCall({action:'disable',subscription:sub.toJSON()});}finally{await sub.unsubscribe();}}
 localStorage.removeItem(PUSH_OWNER);
}
