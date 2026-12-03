import {getSiteAuth} from './site-auth';
export const PUSH_WORKER=process.env.NODE_ENV==='development'?'/desktop-push/sw.js':'/_core-language-assets/desktop-push/sw.js';
export const PUSH_OWNER='stbn.desktopPush.owner.v1';
export const PUSH_GUEST_TOKEN='stbn.push.guestToken.v1';
export function guestPushToken(){let token=localStorage.getItem(PUSH_GUEST_TOKEN);if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem(PUSH_GUEST_TOKEN,token);}return token;}
export async function desktopPushCall<T=Record<string,unknown>>(data:Record<string,unknown>):Promise<T>{
 const auth=await getSiteAuth();
 const {getFunctions,httpsCallable}=await import('firebase/functions');
 const savedGuestToken=data.action==='open'?localStorage.getItem(PUSH_GUEST_TOKEN):null;
 const payload=['enable','disable','claim','messaging'].includes(String(data.action))?{...data,language:typeof navigator==='undefined'?'en':navigator.languages?.[0]||navigator.language||'en',guestToken:guestPushToken()}:savedGuestToken?{...data,guestToken:savedGuestToken}:data;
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
 // Keep the scope/subscription, but force older Safari handlers off immutable
 // asset caches. The revision changes the script URL, not the worker scope.
 const r=await navigator.serviceWorker.register(PUSH_WORKER+'?v=20261202-direct-reader-4',{updateViaCache:'none'});
 if(r.active)await r.update();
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
 if(sub){try{await desktopPushCall({action:'disable',subscription:sub.toJSON()});}finally{
  try{const messaging=await import('firebase/messaging');if(await messaging.isSupported())await messaging.unregister(messaging.getMessaging((await getSiteAuth()).app));}catch{/* Unsubscribing also revokes the underlying delivery endpoint. */}
  await sub.unsubscribe();
 }}
 localStorage.removeItem(PUSH_OWNER);
}

// Reuse the consenting browser's existing subscription and dedicated worker.
// Do not initialize a second worker or subscribe browsers to paid FCM topics.
export async function registerFirebasePush(r:ServiceWorkerRegistration,publicKey:string,expectedUid:string|undefined){
 if(Notification.permission!=='granted'||!localStorage.getItem(PUSH_OWNER))return false;
 const auth=await getSiteAuth();
 if(auth.currentUser?.uid!==expectedUid)return false;
 const messaging=await import('firebase/messaging');
 if(!await messaging.isSupported())return false;
 if(Notification.permission!=='granted'||auth.currentUser?.uid!==expectedUid)return false;
 const instance=messaging.getMessaging(auth.app);let fid='';
 const stop=messaging.onRegistered(instance,value=>{fid=value;});
 try{
  await messaging.register(instance,{vapidKey:publicKey,serviceWorkerRegistration:r});
  if(!fid||auth.currentUser?.uid!==expectedUid)return false;
  const sub=await r.pushManager.getSubscription();if(!sub)return false;
  await desktopPushCall({action:'messaging',fid,subscription:sub.toJSON()});
  return true;
 }finally{stop();}
}
