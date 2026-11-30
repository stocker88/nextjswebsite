import s from '../styles/AccountLogin.module.css';
import {useEffect,useState} from 'react';
import {useSiteAccount} from './SiteAccount';
import {desktopPushSupported,stopDesktopPush,PUSH_WORKER,PUSH_OWNER} from '../lib/desktop-push';
export default function DesktopPushSettings(){
 const {user}=useSiteAccount();const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  if(!desktopPushSupported())return;
  let active=true;
  const check=async()=>{const r=await navigator.serviceWorker.getRegistration(PUSH_WORKER),sub=await r?.pushManager.getSubscription();if(active)setEnabled(!!sub&&Notification.permission==='granted'&&localStorage.getItem(PUSH_OWNER)===user?.uid);};
  void check().catch(()=>{});window.addEventListener('desktop-push-changed',check);
  return()=>{active=false;window.removeEventListener('desktop-push-changed',check)};
 },[user?.uid]);
 if(!user||!desktopPushSupported())return null;
 async function disable(){setBusy(true);setMessage('');try{await stopDesktopPush();setEnabled(false);setMessage('Browser notifications disabled. Your mobile notifications are unchanged.');}catch{setMessage('Could not update notifications. Please try again.');}finally{setBusy(false);}}
 return <section className={s.settingsPanel}><h2>Browser notifications</h2><p>{enabled?'Browser permission enabled. Use a test to confirm notifications appear on your device.':'Get alerts on this browser using your app notification preferences.'}</p><button disabled={busy} onClick={()=>enabled?void disable():window.dispatchEvent(new Event('manage-desktop-push'))}>{busy?'Please wait…':enabled?'Turn off on this browser':'Enable notifications'}</button>{enabled&&<button disabled={busy} onClick={()=>window.dispatchEvent(new Event('test-desktop-push'))}>Test notification</button>}{message&&<p role="status">{message}</p>}</section>;
}
