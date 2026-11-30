import {useEffect,useState,useRef} from 'react';
import {pushRegistration} from '../lib/desktop-push';
import {useSiteLanguage} from '../lib/localization/use-site-language';
import s from '../styles/DesktopPush.module.css';

// A local display test, not a claim that a remote FCM message was delivered.
export default function DesktopPushTest({onClose}:{onClose:()=>void}){
 const {t}=useSiteLanguage();
 const [state,setState]=useState<'sending'|'ask'|'help'|'confirmed'>('sending');
 const started=useRef(false);
 const [error,setError]=useState('');
 async function test(){
  setState('sending');setError('');
  try{
   if(Notification.permission!=='granted')throw new Error('permission');
   const registration=await pushRegistration();
   await registration.showNotification(t('Stocks to Buy Now · Test notification'),{
    body:t('If you can see this notification, return to the website and choose “Yes, I saw it”.'),
    icon:'/_core-language-assets/desktop-push/icon.png',
    tag:'stbn-display-test-'+crypto.randomUUID(),
   });
   setState('ask');
  }catch{setError(t('The test could not be displayed. Check your notification settings and try again.'));setState('help');}
 }
 useEffect(()=>{if(!started.current){started.current=true;void test();}},[]);
 const mac=typeof navigator!=='undefined'&&/Mac/.test(navigator.platform)&&navigator.maxTouchPoints<=1;
 return <section className={s.prompt} aria-label={t('Check your notifications')}>
  <strong>{t(state==='confirmed'?'Notification test confirmed':'Check your notifications')}</strong>
  <div role="status">{state==='sending'?<p>{t('Preparing a test notification…')}</p>:state==='confirmed'?<p>{t('You confirmed seeing the test on this browser. Your membership and app preferences apply to future alerts.')}</p>:<p>{t('Browser permission is enabled. Did you see the test notification on your screen?')}</p>}</div>
  {error&&<p role="alert">{error}</p>}
  {state==='help'&&<><p>{t('Allow notifications for this website in your browser’s site settings.')}</p><p>{mac?t('On Mac: System Settings → Notifications → Google Chrome or Safari → Allow Notifications. If you installed the website as an app, check its entry too.'):t('In your device’s notification settings, allow notifications for your browser or installed website app.')}</p><p>{t('Also check Do Not Disturb or Focus and notification settings while sharing your screen. The website cannot read these system settings.')}</p></>}
  <div>{state==='confirmed'?<button onClick={onClose}>{t('Done')}</button>:<>
   {state==='ask'&&<><button onClick={()=>setState('confirmed')}>{t('Yes, I saw it')}</button><button onClick={()=>setState('help')}>{t('No, help me')}</button></>}
   {state==='help'&&<button onClick={()=>void test()}>{t('Test again')}</button>}
   <button onClick={onClose}>{t('Not now')}</button>
  </>}</div>
 </section>;
}
