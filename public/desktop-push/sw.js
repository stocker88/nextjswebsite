/* Dedicated scope: does not replace the Flutter app worker or cache website pages. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('push',event=>{
 let data;try{data=event.data.json();}catch{return;}
 if(!/^[a-f0-9]{64}$/.test(data.id||''))return;
 event.waitUntil(self.registration.showNotification(data.title||'Stocks To Buy Now Research',{
  body:data.body||'',tag:'stbn-'+data.id,data:{id:data.id,guest:data.guest===true},renotify:false
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();const id=event.notification.data?.id;
 if(!/^[a-f0-9]{64}$/.test(id||''))return;
 // Both guest and member clicks resolve the stored job after sign-in and
 // server-side access checks. Never navigate to an arbitrary payload URL.
 event.waitUntil(self.clients.openWindow(self.location.origin+'/account/?desktopAlert='+id));
});
