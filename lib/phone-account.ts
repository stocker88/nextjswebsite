import type {Auth,AuthCredential,User} from 'firebase/auth';
export function phoneE164(value:string){const v=value.replace(/[\s().-]/g,'');if(!/^\+[1-9]\d{7,14}$/.test(v))throw new Error('Enter your phone number with its country code, for example +1 555 123 4567.');return v;}
export type PhoneSdk=Pick<typeof import('firebase/auth'),'linkWithCredential'|'signInWithCredential'>;
/** A collision never moves a phone provider, merges accounts or copies billing. */
export async function completePhoneAccount(auth:Auth,sdk:PhoneSdk,credential:AuthCredential,originalUid:string|null,mode:'link'|'signin'|'switch'){
 if((auth.currentUser?.uid||null)!==originalUid)throw new Error('Your account changed. Request a new verification code.');
 if(mode==='link'){
  const user=auth.currentUser;if(!user)throw new Error('Sign in before linking a phone number.');
  const result=await sdk.linkWithCredential(user,credential);
  if(result.user.uid!==originalUid)throw new Error('Account verification failed.');
  await result.user.reload();return result.user;
 }
 return (await sdk.signInWithCredential(auth,credential)).user;
}
export function phoneError(error:unknown){
 const code=(error as {code?:string}).code;
 const messages:Record<string,string>={
 'auth/invalid-verification-code':'That code is incorrect. Please try again.',
 'auth/code-expired':'That code has expired. Request a new code.',
 'auth/session-expired':'That code has expired. Request a new code.',
 'auth/invalid-phone-number':'Enter a valid phone number including its country code.',
 'auth/too-many-requests':'Too many attempts. Please wait before requesting another code.',
 'auth/quota-exceeded':'SMS verification is temporarily unavailable. Please try again later.',
 'auth/captcha-check-failed':'Please complete the security check again.',
 'auth/requires-recent-login':'Sign in again, then link your phone number.',
 'auth/provider-already-linked':'A phone number is already linked to this account.',
 'auth/operation-not-allowed':'Phone sign-in is temporarily unavailable. Please contact support.',
 'auth/network-request-failed':'Check your connection and try again.',
 'auth/multi-factor-auth-required':'This account requires additional verification. Please continue in the app.'};
 return messages[code||'']||(!code&&error instanceof Error?error.message:'Phone verification could not be completed. Please try again.');
}
