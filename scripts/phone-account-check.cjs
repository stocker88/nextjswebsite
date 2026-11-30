const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const exportsObject={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/phone-account.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:exportsObject});
const {phoneE164,completePhoneAccount}=exportsObject;
(async()=>{
 assert.equal(phoneE164('+1 (555) 123-4567'),'+15551234567');assert.throws(()=>phoneE164('5551234567'));assert.throws(()=>phoneE164('+1<script>'));
 let calls=0;const a={uid:'desktop',reload:async()=>{}},auth={currentUser:a};
 const sdk={linkWithCredential:async()=>{calls++;return {user:a}},signInWithCredential:async()=>{calls++;return {user:{uid:'paid-phone'}}}};
 assert.equal((await completePhoneAccount(auth,sdk,{},'desktop','link')).uid,'desktop');
 await assert.rejects(()=>completePhoneAccount(auth,sdk,{},'different','link'));assert.equal(calls,1);
 await assert.rejects(()=>completePhoneAccount(auth,{...sdk,linkWithCredential:async()=>{throw {code:'auth/credential-already-in-use'}}},{},'desktop','link'));assert.equal(calls,1,'collision must never sign in automatically');
 assert.equal((await completePhoneAccount(auth,sdk,{},'desktop','switch')).uid,'paid-phone');
 await assert.rejects(()=>completePhoneAccount({currentUser:null},sdk,{},null,'link'));
 assert.equal((await completePhoneAccount({currentUser:null},sdk,{},null,'signin')).uid,'paid-phone');
 console.log('PASS international phone validation, UID retention, collision isolation, explicit account switch and phone sign-in');
})().catch(e=>{console.error(e);process.exitCode=1});
