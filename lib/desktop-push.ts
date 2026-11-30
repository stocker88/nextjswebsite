import {getSiteAuth} from './site-auth';
export const PUSH_WORKER='/_core-language-assets/desktop-push/sw.js';
export const PUSH_OWNER='stbn.desktopPush.owner.v1';
export async function desktopPushCall<T=Record<string,unknown>>(data:Record<string,unknown>):Promise<T>{
 const auth=await getSiteAuth();if(!auth.currentUser)throw new Error('Please sign in.');
 const {getFunctions,httpsCallable}=await import('firebase/functions');
 return (await httpsCallable<Record<string,unknown>,T>(getFunctions(auth.app),'desktopPush')(data)).data;
}
export function desktopPushSupported(){return typeof window!=='undefined'&&window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;}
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
