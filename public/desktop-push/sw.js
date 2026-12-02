/* One renderer for native Web Push and Firebase Console campaigns. Do not import
 * the FCM worker SDK: automatic display bypasses eligibility and duplicates this
 * handler. Payload shape: @firebase/messaging MessagePayloadInternal (0.13.3).
 * Dedicated scope leaves the Flutter app worker unchanged.
 */
const PUSH_API='https://us-central1-stocker-fcda2.cloudfunctions.net/desktopPush';
const BRAND_ICON='/_core-language-assets/desktop-push/icon.png';
function notificationMedia(payload){
 const n=payload.notification||{},d=payload.data||{};
 function https(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048?u.href:'';}catch{return '';}}
 const image=https(n.image)||https(payload.image)||https(d.imageUrl);
 const icon=https(d.thumbnailUrl)||https(n.icon)||image||BRAND_ICON;
 return {icon,...(image?{image}:{})};
}
const PUBLIC_TOPICS=['everyone','results','insights'];
self.addEventListener('install',()=>self.skipWaiting());
function campaignTopic(payload){
 const data=payload.data||{},declared=[data.topic,data.audience].filter(Boolean);
 if(declared.some(t=>!PUBLIC_TOPICS.includes(t))||new Set(declared).size>1)return null;
 if(data.notificationType&&!['insight_post','insightPostTaggedNotificationType','results','everyone','insights'].includes(data.notificationType))return null;
 return declared[0]||(data.notificationType==='results'?'results':data.notificationType?.startsWith('insight')?'insights':'everyone');
}
function normalizePush(payload){
 if(!payload||typeof payload!=='object')return null;
 if(/^[a-f0-9]{64}$/.test(payload.id||''))return {id:payload.id,title:String(payload.title||'Stocks To Buy Now Research').slice(0,160),body:String(payload.body||'').slice(0,500),native:true,...notificationMedia(payload)};
 if(!payload.fcmMessageId||!['269261832880','/topics/web_general'].includes(payload.from))return null;
 const topic=campaignTopic(payload),n=payload.notification||{},d=payload.data||{};
 if(!topic||typeof n.title!=='string'||!n.title.trim())return null;
 // Stored alert IDs still require the recipient receipt and current membership
 // on open. Arbitrary campaign URLs cannot bypass access checks.
 const alertId=/^[a-f0-9]{64}$/.test(d.desktopAlert||'')?d.desktopAlert:null;
 return {id:alertId||'fcm:'+String(payload.fcmMessageId).slice(0,250),alertId,topic,native:false,title:n.title.slice(0,160),body:String(n.body||'').slice(0,500),...notificationMedia(payload)};
}
async function campaignAllowed(topic){
 try{
  const sub=await self.registration.pushManager.getSubscription();if(!sub)return false;
  const response=await fetch(PUSH_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:{action:'campaign',topic,subscription:sub.toJSON()}})});
  if(!response.ok)return false;
  return (await response.json()).result?.allowed===true;
 }catch{return false;} // Never fall back to guest rules for an unverified member.
}
async function digest(text){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');}
async function reserveNotification(message){
 const now=Date.now(),content=await digest(message.title.trim()+'\n'+message.body.trim());
 const keys=['id:'+message.id,'content:'+content];
 // Atomic transaction covers concurrent pushes and service-worker restarts.
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('stbn-push-dedup',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('seen');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('seen','readwrite'),store=tx.objectStore('seen');let duplicate=false,remaining=keys.length;
   keys.forEach(key=>{const read=store.get(key);read.onsuccess=()=>{if(read.result>now)duplicate=true;if(--remaining===0&&!duplicate){store.put(now+86400000,keys[0]);store.put(now+5*60000,keys[1]);}};});
   const cursor=store.openCursor();cursor.onsuccess=()=>{const c=cursor.result;if(c){if(c.value<=now)c.delete();c.continue();}};
   tx.oncomplete=()=>{db.close();resolve(!duplicate);};tx.onerror=()=>{db.close();reject(tx.error);};tx.onabort=()=>{db.close();reject(tx.error);};
  };
 });
}
async function displayPush(message){
 if(!message.native&&!await campaignAllowed(message.topic))return;
 if(!await reserveNotification(message))return;
 await self.registration.showNotification(message.title,{
  body:message.body,icon:message.icon,...(message.image?{image:message.image}:{}),tag:'stbn-'+message.id,data:{id:message.native?message.id:message.alertId,campaign:!message.native},renotify:false
 });
}
self.addEventListener('push',event=>{
 let payload;try{payload=event.data.json();}catch{return;}
 const message=normalizePush(payload);if(!message)return;
 event.waitUntil(displayPush(message));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();const data=event.notification.data||{},id=data.id;
 const path=/^[a-f0-9]{64}$/.test(id||'')?'/notification-post/?desktopAlert='+id:data.campaign===true?'/continue/':null;
 if(path)event.waitUntil(self.clients.openWindow(self.location.origin+path));
});
