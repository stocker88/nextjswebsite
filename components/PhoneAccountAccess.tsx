import {useEffect,useId,useRef,useState} from 'react';
import type {AuthCredential,RecaptchaVerifier} from 'firebase/auth';
import {getSiteAuth} from '../lib/site-auth';
import {clientLanguage} from '../lib/localization/client-language';
import {completePhoneAccount,phoneE164,phoneError} from '../lib/phone-account';
import s from '../styles/AccountLogin.module.css';
export default function PhoneAccountAccess({mode='signin',onComplete}:{mode?:'signin'|'link';onComplete?:()=>void}){
 const id='phone-captcha-'+useId().replace(/:/g,''),verifier=useRef<RecaptchaVerifier|null>(null),flight=useRef(false),mounted=useRef(true);
 const [phone,setPhone]=useState(''),[code,setCode]=useState(''),[verification,setVerification]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [collision,setCollision]=useState<AuthCredential|null>(null),[originalUid,setOriginalUid]=useState<string|null>(null),[retryAt,setRetryAt]=useState(0);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;verifier.current?.clear();verifier.current=null}},[]);
 async function run(action:()=>Promise<void>){if(flight.current)return;flight.current=true;setBusy(true);setError('');try{await action()}catch(e){if(mounted.current)setError(phoneError(e))}finally{flight.current=false;if(mounted.current)setBusy(false)}}
 async function send(){await run(async()=>{
  if(Date.now()<retryAt)throw new Error('Please wait one minute before requesting another code.');
  const number=phoneE164(phone),auth=await getSiteAuth(),sdk=await import('firebase/auth');
  if(mode==='link'&&!auth.currentUser)throw new Error('Sign in before linking a phone number.');
  setOriginalUid(auth.currentUser?.uid||null);setCollision(null);setVerification('');setCode('');setMessage('');
  auth.languageCode=clientLanguage();verifier.current?.clear();verifier.current=new sdk.RecaptchaVerifier(auth,id,{size:'normal'});
  const verificationId=await new sdk.PhoneAuthProvider(auth).verifyPhoneNumber(number,verifier.current);
  if(mounted.current){setVerification(verificationId);setRetryAt(Date.now()+60000);setMessage('Verification code sent.');}
 })}
 async function verify(){await run(async()=>{
  if(!/^\d{6}$/.test(code.trim()))throw new Error('Enter the six-digit verification code.');
  const sdk=await import('firebase/auth'),auth=await getSiteAuth(),credential=sdk.PhoneAuthProvider.credential(verification,code.trim());
  try{await completePhoneAccount(auth,sdk,credential,originalUid,mode);setVerification('');setCode('');setMessage(mode==='link'?'Phone number linked to this account.':'Signed in. Checking your account and devices…');onComplete?.()}
  catch(e){if(mode==='link'&&(e as {code?:string}).code==='auth/credential-already-in-use'){setCollision(credential);setCode('');setMessage('');return}throw e}
 })}
 async function switchAccount(){await run(async()=>{if(!collision)return;const auth=await getSiteAuth(),sdk=await import('firebase/auth');await completePhoneAccount(auth,sdk,collision,originalUid,'switch');setCollision(null);setVerification('');setMessage('Signed in to your phone-linked account. Checking membership and devices…');onComplete?.()})}
 return <section id="phone-access" className={s.phonePanel} aria-label="Phone account access"><h2>{mode==='link'?'Link your phone number':'Already use the app with a phone number?'}</h2><p>Use the same number as your app account to access its membership. Apple purchases already verified on that account are checked automatically.</p><label>Phone number with country code<input type="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={phone} disabled={busy||!!verification} onChange={e=>setPhone(e.target.value)}/></label><p className={s.hint}>By requesting a code, you agree to receive a verification SMS. Standard message rates may apply. Google processes the number for authentication and abuse prevention.</p><div id={id}/>{!verification?<button type="button" disabled={busy} onClick={()=>void send()}>{busy?'Sending…':'Send verification code'}</button>:collision?<div role="status"><p>This phone number belongs to another account. Switch to that account to check its membership. Your current account will stay separate; neither account will be deleted or merged.</p><button type="button" disabled={busy} onClick={()=>void switchAccount()}>Use my phone-linked account</button><button type="button" disabled={busy} onClick={()=>{setCollision(null);setVerification('');setMessage('');}}>Keep this account</button></div>:<><label>Verification code<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} disabled={busy} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label><button type="button" disabled={busy} onClick={()=>void verify()}>{busy?'Verifying…':mode==='link'?'Verify and link phone':'Verify and sign in'}</button><button type="button" disabled={busy} onClick={()=>{setVerification('');setCode('');setMessage('');}}>Change number or resend code</button></>}{message&&<p role="status">{message}</p>}{error&&<p role="alert" className={s.error}>{error}</p>}<details><summary>Missing an Apple purchase?</summary><p className={s.hint}>If your Apple purchase has not synced, use Restore Purchases in the iPhone app while signed in to this same account. Linking a number does not transfer a purchase from another profile.</p></details></section>;
}
