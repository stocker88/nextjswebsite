// Narrow production migration: preserve reads, restrict rumor writes, then set
// the cutover timestamp so queued events from the old rules cannot be trusted.
const cp=require('node:child_process');
(async()=>{
 const token=cp.execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim();
 const api=async(url,body,method='GET')=>{const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'x-goog-user-project':'stocker-fcda2','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(JSON.stringify(d));return d};
 const base='https://firebaserules.googleapis.com/v1/projects/stocker-fcda2';
 const release=await api(base+'/releases/cloud.firestore');
 const rules=await api('https://firebaserules.googleapis.com/v1/'+release.rulesetName);
 const file=rules.source.files.find(f=>f.content.includes('service cloud.firestore'));
 if(!file||!file.content.includes("match /adminSignalSources/{document=**}"))throw Error('Unexpected live rules');
 if(!file.content.includes("match /rumors/{id}")){
  const generic="request.auth != null && !(collection in ['ultra',";
  if(!file.content.includes(generic))throw Error('Generic rules changed; review required');
  file.content=file.content.replace(generic,"request.auth != null && !(collection in ['rumors', 'ultra',");
  file.content=file.content.replace('    match /{collection}/{document=**} {',"    // Rumor research may be published only by signal admins or backend services.\n    match /rumors/{id} {\n      allow read: if request.auth != null;\n      allow write: if isSignalAdmin();\n    }\n    match /{collection}/{document=**} {");
  const created=await api(base+'/rulesets',{source:rules.source},'POST');
  const current=await api(base+'/releases/cloud.firestore');if(current.rulesetName!==release.rulesetName)throw Error('Live rules changed concurrently; not releasing');
  console.log('Previous ruleset:',release.rulesetName);
  await api(base+'/releases/cloud.firestore',{release:{name:release.name,rulesetName:created.name},updateMask:'rulesetName'},'PATCH');
  const verified=await api(base+'/releases/cloud.firestore');if(verified.rulesetName!==created.name)throw Error('Rules release not verified');
  console.log('Active ruleset:',created.name);
 }else if(!file.content.includes("['rumors', 'ultra'"))throw Error('Existing rumor match needs manual verification');
 const doc='https://firestore.googleapis.com/v1/projects/stocker-fcda2/databases/(default)/documents/adminSignalSources/institutionalApiV1';
 const config=await api(doc);if(!config.fields?.rumorTrustedAfter){await api(doc+'?updateMask.fieldPaths=rumorTrustedAfter',{fields:{rumorTrustedAfter:{stringValue:new Date().toISOString()}}},'PATCH');}
 console.log('Protected rumor cutover verified');
})().catch(e=>{console.error(e.message);process.exitCode=1});
