import {useEffect,useState} from 'react';
import type {User} from 'firebase/auth';
import {useRouter} from 'next/router';
import {desktopPushCall,desktopPushSupported,pushRegistration,stopDesktopPush,PUSH_OWNER} from '../lib/desktop-push';
import {rememberDesktopThread} from '../lib/desktop-access';
import {useSiteLanguage} from '../lib/localization/use-site-language';
import s from '../styles/DesktopPush.module.css';
type Alert={closed?:boolean;message?:string;title?:string;body?:string;postId?:string;ultraPostId?:string;topic?:string;href?:string};
export default function DesktopPushPrompt({user,allowed}:{user:User|null;allowed:boolean}){
 const {t}=useSiteLanguage(),router=useRouter();
 const [visible,setVisible]=useState(false),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[key,setKey]=useState(''),[alert,setAlert]=useState<Alert|null>(null);
 useEffect(()=>{
  if(!desktopPushSupported())return;
  let active=true;
  const sync=async()=>{
   const owner=localStorage.getItem(PUSH_OWNER);
   if(owner&&owner!==user?.uid){await stopDesktopPush().catch(()=>{});}
   if(!user||!allowed||!active){setVisible(false);return;}
   const config=await desktopPushCall<{publicKey:string}>({action:'config'});if(!active)return;setKey(config.publicKey);
   if(owner===user.uid&&Notification.permission==='granted'){
    const r=await pushRegistration(),sub=await r.pushManager.getSubscription();
    if(sub){if(!active)return;const {getSiteAuth}=await import('../lib/site-auth');if(!active||(await getSiteAuth()).currentUser?.uid!==user.uid)return;await desktopPushCall({action:'enable',subscription:sub.toJSON()});if(active)setEnabled(true);return;}
   }
   const dismissed=Number(localStorage.getItem('stbn.push.dismissed:'+user.uid)||0);
   if(active)setVisible(Notification.permission!=='denied'&&Date.now()-dismissed>30*86400000);
  };
  void sync().catch(()=>{/* Optional notifications never block account access. */});
  const manage=()=>{setMessage('');setVisible(true);};window.addEventListener('manage-desktop-push',manage);
  return()=>{active=false;window.removeEventListener('manage-desktop-push',manage);setEnabled(false);};
 },[user?.uid,allowed]);
 useEffect(()=>{
  const id=router.query.desktopAlert;if(!user||!allowed||typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))return;
  let active=true;void desktopPushCall<Alert>({action:'open',id}).then(value=>{if(active)setAlert(value)}).catch(()=>{if(active)setAlert({closed:true,message:'This alert is unavailable for this account, or your membership could not be verified. Please try again.'})});
  return()=>{active=false};
 },[user?.uid,allowed,router.query.desktopAlert]);
 async function enable(){
  if(!user||!key)return;setBusy(true);setMessage('');const uid=user.uid;
  try{
   const permission=await Notification.requestPermission();
   if(permission!=='granted'){setMessage(t('Notifications are blocked. You can change this in your browser’s site settings.'));return;}
   const r=await pushRegistration();
   const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   const sub=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
   const {getSiteAuth}=await import('../lib/site-auth');if((await getSiteAuth()).currentUser?.uid!==uid){await sub.unsubscribe();return;}
   await desktopPushCall({action:'enable',subscription:sub.toJSON()});localStorage.setItem(PUSH_OWNER,uid);setEnabled(true);setMessage(t('Desktop notifications enabled. Your membership and app preferences apply.'));
  }catch{setMessage(t('Could not enable notifications. Please try again.'));}finally{setBusy(false);}
 }
 function dismiss(){if(user)localStorage.setItem('stbn.push.dismissed:'+user.uid,String(Date.now()));setVisible(false);}
 if(!allowed||!user)return null;
 return <>{visible&&<section className={s.prompt} aria-label={t('Desktop notifications')}><strong>{t('Stay up to date with your alerts')}</strong><p>{t('Receive browser notifications based on your membership and app notification preferences.')}</p>{message&&<p role="status">{message}</p>}<div>{enabled?<button disabled={busy} onClick={()=>{setBusy(true);void stopDesktopPush().then(()=>{setEnabled(false);setMessage(t('Desktop notifications disabled.'));}).catch(()=>setMessage(t('Please try again.'))).finally(()=>setBusy(false));}}>{t('Turn off on this browser')}</button>:<button disabled={busy||!key} onClick={()=>void enable()}>{busy?t('Please wait…'):t('Enable notifications')}</button>}<button disabled={busy} onClick={dismiss}>{t('Not now')}</button></div></section>}{alert&&<div className={s.backdrop}><section className={s.dialog} role="dialog" aria-modal="true" aria-label={t('Notification')}><h2>{alert.closed?t('Alert unavailable'):alert.title}</h2><p>{alert.message||alert.body}</p>{!alert.closed&&<button onClick={()=>{if(alert.postId)rememberDesktopThread('https://www.stockstobuynow.ai/insight_details_page?postId='+encodeURIComponent(alert.postId));void router.push(alert.href||'/continue/');setAlert(null);}}>{t('Open research')}</button>}<button autoFocus onClick={()=>{setAlert(null);void router.replace('/account/',undefined,{shallow:true});}}>{t('Close')}</button></section></div>}</>;
}
