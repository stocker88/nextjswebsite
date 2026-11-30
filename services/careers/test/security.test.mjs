import test from 'node:test';
import assert from 'node:assert/strict';
import {validateApplication,validatePdf,MAX_PDF} from '../validation.mjs';
import {deviceCookie,verifyIdentity} from '../auth.mjs';
import worker from '../worker.mjs';
const valid=()=>({role:'analyst',firstName:'Test',lastName:'Applicant',city:'Paris',country:'France',phone:'',location:'Remote',authorization:'Yes',sponsorship:'No',availability:'Next month',source:'',skills:'',answer:'A research project.',links:'https://example.com',education:[],experience:[],confirm:true,privacy:true});
test('application allowlist, required acknowledgements and safe links',()=>{
 assert.equal(validateApplication({...valid(),admin:true},['analyst']).admin,undefined);
 for(const patch of [{role:'unknown'},{confirm:false},{privacy:false},{website:'bot'},{links:'javascript:alert(1)'},{links:'https://user:pass@example.com'},{answer:'x'.repeat(3001)}])assert.throws(()=>validateApplication({...valid(),...patch},['analyst']));
});
test('PDF signature, size and active content rejection',()=>{
 const pdf=s=>new TextEncoder().encode('%PDF-1.7\n1 0 obj << /Type /Catalog '+s+' >> endobj\n%%EOF');
 assert.equal(validatePdf(pdf(''),'resume.pdf','application/pdf'),true);
 for(const s of ['/JavaScript','/J#53','/EmbeddedFile','/OpenAction','/Encrypt'])assert.throws(()=>validatePdf(pdf(s),'resume.pdf','application/pdf'));
 assert.throws(()=>validatePdf(pdf(''),'resume.html','application/pdf'));
 assert.throws(()=>validatePdf(new Uint8Array(MAX_PDF+1),'resume.pdf','application/pdf'));
 assert.throws(()=>validatePdf(new TextEncoder().encode('<html>fake PDF</html>'),'resume.pdf','application/pdf'));
});
test('device signatures cannot be changed or reused with another secret',async()=>{
 const secret='a'.repeat(40),a=await deviceCookie(null,secret);
 assert.equal((await deviceCookie(a.value,secret)).id,a.id);
 assert.notEqual((await deviceCookie(a.value+'tampered',secret)).id,a.id);
 assert.notEqual((await deviceCookie(a.value,'b'.repeat(40))).id,a.id);
});
test('missing or fabricated identity rejected',async()=>{
 await assert.rejects(()=>verifyIdentity(new Request('https://example.com')));
 await assert.rejects(()=>verifyIdentity(new Request('https://example.com',{headers:{Authorization:'Bearer fabricated.token.value'}})));
});
test('unconfigured backend fails closed; no list or download routes',async()=>{
 const base='https://www.stockstobuynow.ai/company/careers/api';
 for(const path of ['/submit','/applications','/download']){
  const r=await worker.fetch(new Request(base+path),{});assert.equal(r.status,503);
 }
 const enabled={APPLICATIONS_ENABLED:'true',APPLICATIONS_REPOSITORY:{},APPLICATIONS_FILES:{},DEVICE_SECRET:'x'.repeat(40),TURNSTILE_SECRET:'test'};
 for(const path of ['/applications','/download'])assert.equal((await worker.fetch(new Request(base+path),enabled)).status,404);
 assert.equal((await worker.fetch(new Request(base+'/submit',{method:'POST',headers:{Origin:'https://evil.example'}}),enabled)).status,403);
});
