import {useEffect,useState} from 'react';
import type {User} from 'firebase/auth';
import {useRouter} from 'next/router';
import {desktopPushCall,desktopPushSupported,needsHomeScreenPush,pushRegistration,stopDesktopPush,registerFirebasePush,PUSH_OWNER} from '../lib/desktop-push';
import {rememberDesktopThread} from '../lib/desktop-access';
import {desktopAlertRoute,type DesktopAlert as Alert} from '../lib/desktop-alert-route';
import {useSiteLanguage} from '../lib/localization/use-site-language';
import s from '../styles/DesktopPush.module.css';
import DesktopPushTest from './DesktopPushTest';
export default function DesktopPushPrompt({user,allowed}:{user:User|null;allowed:boolean}){
 const {t}=useSiteLanguage(),router=useRouter();
 const [testing,setTesting]=useState(false);
 const [homeScreenHelp,setHomeScreenHelp]=useState(false);
 const [visible,setVisible]=useState(false),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[key,setKey]=useState(''),[alert,setAlert]=useState<Alert|null>(null);
 useEffect(()=>{
  const needsInstall=needsHomeScreenPush();setHomeScreenHelp(needsInstall);
  if(needsInstall){
   let dismissed=0;try{dismissed=Number(localStorage.getItem('stbn.push.dismissed:'+(user?.uid||'guest'))||0);}catch{/* Instructions also work without storage. */}
   setVisible(allowed&&Date.now()-dismissed>=86400000);
   return;
  }
  if(!desktopPushSupported())return;
  let active=true;
  const sync=async()=>{
   const owner=localStorage.getItem(PUSH_OWNER);
   const expected=user?.uid||'guest';
   // Stop guest delivery immediately during account/device verification, but
   // preserve the browser's consent so it can resume under account rules.
   if(owner==='guest'&&user&&!allowed){
    const r=await pushRegistration(),sub=await r.pushManager.getSubscription();
    if(sub&&active){await desktopPushCall({action:'claim',subscription:sub.toJSON()});if(active)localStorage.setItem(PUSH_OWNER,user.uid);}
    if(active)setVisible(false);return;
   }
   if(owner&&owner!==expected&&!(owner==='guest'&&user&&allowed)){await stopDesktopPush().catch(()=>{});}
   if(!allowed||!active){setVisible(false);return;}
   const config=await desktopPushCall<{publicKey:string}>({action:'config'});if(!active)return;setKey(config.publicKey);
   if((owner===expected||(owner==='guest'&&user))&&Notification.permission==='granted'){
    const r=await pushRegistration(),sub=await r.pushManager.getSubscription();
    if(sub){if(!active)return;const {getSiteAuth}=await import('../lib/site-auth');if(!active||(await getSiteAuth()).currentUser?.uid!==user?.uid)return;await desktopPushCall({action:'enable',subscription:sub.toJSON()});if(active){localStorage.setItem(PUSH_OWNER,expected);setEnabled(true);setVisible(false);await registerFirebasePush(r,config.publicKey,user?.uid).catch(()=>false);}return;}
   }
   const dismissed=Number(localStorage.getItem('stbn.push.dismissed:'+expected)||0);
   if(active)setVisible(Notification.permission!=='denied'&&Date.now()-dismissed>=86400000);
  };
  void sync().catch(()=>{/* Optional notifications never block account access. */});
  const test=()=>setTesting(true);window.addEventListener('test-desktop-push',test);
  const manage=()=>{setEnabled(false);setMessage('');setVisible(true);};window.addEventListener('manage-desktop-push',manage);
  return()=>{active=false;window.removeEventListener('manage-desktop-push',manage);window.removeEventListener('test-desktop-push',test);setTesting(false);setEnabled(false);};
 },[user?.uid,allowed]);
 useEffect(()=>{
  if(router.pathname==='/notification-post')return;
  const id=router.query.desktopAlert;if(!user||!allowed||typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))return;
  let active=true;void desktopPushCall<Alert>({action:'open',id}).then(value=>{
   if(!active)return;
   const destination=desktopAlertRoute(value);
   if(destination){
    if(value.postId)rememberDesktopThread('https://www.stockstobuynow.ai/insight_details_page?postId='+encodeURIComponent(value.postId));
    window.location.replace(destination);return;
   }
   setAlert(value);
  }).catch(()=>{if(active)setAlert({closed:true,message:'This alert is unavailable for this account, or your membership could not be verified. Please try again.'})});
  return()=>{active=false};
 },[user?.uid,allowed,router.query.desktopAlert]);
 async function enable(){
  if(!key)return;setBusy(true);setMessage('');const uid=user?.uid;
  try{
   const permission=await Notification.requestPermission();
   if(permission!=='granted'){setMessage(t('Notifications are blocked. You can change this in your browser’s site settings.'));return;}
   const r=await pushRegistration();
   const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   const sub=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
   const {getSiteAuth}=await import('../lib/site-auth');if((await getSiteAuth()).currentUser?.uid!==uid){await sub.unsubscribe();return;}
   await desktopPushCall({action:'enable',subscription:sub.toJSON()});localStorage.setItem(PUSH_OWNER,uid||'guest');setEnabled(true);setTesting(true);setVisible(false);window.dispatchEvent(new Event('desktop-push-changed'));
   // Native delivery remains available if Firebase is temporarily unavailable;
   // refresh registration on the next visit without asking for consent again.
   await registerFirebasePush(r,key,uid).catch(()=>false);
  }catch{setMessage(t('Could not enable notifications. Please try again.'));}finally{setBusy(false);}
 }
 function dismiss(){try{localStorage.setItem('stbn.push.dismissed:'+(user?.uid||'guest'),String(Date.now()));}finally{setVisible(false);}}
 if(!allowed)return null;
 if(homeScreenHelp)return visible?<section className={`${s.prompt} ${s.installHint}`} aria-label={t('Browser notifications')}>
  <p>{t('Tap')}{' '}<svg className={s.stepIcon} width="18" height="18" viewBox="0 0 24 24" fill="none" role="img" aria-label={t('Menu')}><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>{' → '}<svg className={s.stepIcon} width="18" height="18" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label={t('More options')}><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>{' → '}{t('Share → Add to Home Screen to enable stocks-to-buy now alerts.')}</p>
  <button className={s.dismissHint} onClick={dismiss} aria-label={t('Not now')}>×</button>
  <svg className={s.shareArrow} width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M14 3v21m-8-8 8 8 8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
 </section>:null;
return <>{testing&&<DesktopPushTest onClose={()=>setTesting(false)}/>} {visible&&!enabled&&!testing&&<section className={s.prompt} aria-label={t('Browser notifications')}><strong>🚨 {t('Get live stocks-to-buy alerts')} 🟢</strong><p>{user?t('Receive browser notifications based on your membership and app notification preferences.'):t('Get market insights, results and updates. No account needed. Enable alerts to receive browser notifications.')}</p>{message&&<p role="status">{message}</p>}<div><button disabled={busy||!key} onClick={()=>void enable()}>{busy?t('Please wait…'):t('Enable notifications')}</button><button disabled={busy} onClick={dismiss}>{t('Not now')}</button></div></section>}{alert&&<div className={s.backdrop}><section className={s.dialog} role="dialog" aria-modal="true" aria-label={t('Notification')}><h2>{alert.closed?t('Alert unavailable'):alert.title}</h2><p>{alert.message||alert.body}</p>{!alert.closed&&<button onClick={()=>{if(alert.postId)rememberDesktopThread('https://www.stockstobuynow.ai/insight_details_page?postId='+encodeURIComponent(alert.postId));void router.push(alert.href||'/continue/');setAlert(null);}}>{t('Open research')}</button>}<button autoFocus onClick={()=>{setAlert(null);void router.replace('/account/',undefined,{shallow:true});}}>{t('Close')}</button></section></div>}</>;
}
