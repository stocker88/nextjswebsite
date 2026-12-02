import {SITE_ACCOUNT_HINT_KEY,SITE_ACCOUNT_HINT_TTL} from './site-account-hint';
const PREFIX='stbn.discussion.v1:',TTL=24*60*60*1000,LIMIT=12;
export function savedDiscussionAccount(now=Date.now()):string|null{
 try{const h=JSON.parse(localStorage.getItem(SITE_ACCOUNT_HINT_KEY)||'null');return h?.signedIn===true&&typeof h.uid==='string'&&now>=h.updatedAt&&now-h.updatedAt<SITE_ACCOUNT_HINT_TTL?h.uid:null;}catch{return null;}
}
export function clearDiscussionCache(){try{Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)).forEach(k=>localStorage.removeItem(k));}catch{}}
export function discussionCacheKey(uid:string,location:string){
 const u=new URL(location,'https://www.stockstobuynow.ai');
 return PREFIX+uid+':'+u.searchParams.get('desktopAlert')+':'+(u.searchParams.get('threadPath')||'[]');
}
export function forgetDiscussion(uid:string,location:string){try{localStorage.removeItem(discussionCacheKey(uid,location));}catch{}}
export function readDiscussion<T>(uid:string,location:string,now=Date.now()):T|null{
 try{const key=discussionCacheKey(uid,location),entry=JSON.parse(localStorage.getItem(key)||'null');
  if(entry?.uid!==uid||!entry.value?.article||entry.value.closed||!Number.isFinite(entry.savedAt)||now<entry.savedAt||now-entry.savedAt>TTL){localStorage.removeItem(key);return null;}
  // A later known downgrade invalidates old Pro presentation immediately.
  const membership=JSON.parse(localStorage.getItem('stbn.membershipStatus.v1:'+uid)||'null');
  if(membership?.cachedAt>entry.savedAt&&(membership.value?.status==='unknown'||entry.hadPro&&membership.value?.hasPro!==true)){localStorage.removeItem(key);return null;}
  return entry.value;
 }catch{return null;}
}
export function rememberDiscussion(uid:string,location:string,value:unknown,now=Date.now()){
 try{const v=value as {article?:unknown;closed?:boolean};if(!v.article||v.closed){forgetDiscussion(uid,location);return;}
  const membership=JSON.parse(localStorage.getItem('stbn.membershipStatus.v1:'+uid)||'null');
  const encoded=JSON.stringify({uid,savedAt:now,hadPro:membership?.value?.hasPro===true,value});if(encoded.length>1_000_000)return;
  const entries=Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)).sort((a,b)=>{try{return JSON.parse(localStorage.getItem(a)!).savedAt-JSON.parse(localStorage.getItem(b)!).savedAt;}catch{return 0;}});
  while(entries.length>=LIMIT)localStorage.removeItem(entries.shift()!);
  localStorage.setItem(discussionCacheKey(uid,location),encoded);
 }catch{/* Storage is optional; the authenticated reader remains available. */}
}
