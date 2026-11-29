import sys,json,subprocess,urllib.request,urllib.error,pathlib,zipfile,io,time
P='stocker-fcda2';LOC=f'projects/{P}/locations/us-central1';SA=P+'@appspot.gserviceaccount.com'
token=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
def api(url,body=None,method=None):
 req=urllib.request.Request(url,data=None if body is None else json.dumps(body).encode(),headers={'Authorization':'Bearer '+token,'x-goog-user-project':P,'Content-Type':'application/json'},method=method)
 try:return json.load(urllib.request.urlopen(req,timeout=90))
 except urllib.error.HTTPError as e:raise RuntimeError(str(e.code)+' '+json.loads(e.read()).get('error',{}).get('message','failed')) from None
secret=f'https://secretmanager.googleapis.com/v1/projects/{P}/secrets/firestore-stripe-payments-STRIPE_API_KEY'
p=api(secret+':getIamPolicy');member='serviceAccount:'+SA
b=next((b for b in p.get('bindings',[]) if b['role']=='roles/secretmanager.secretAccessor' and not b.get('condition')),None)
if b is None:b={'role':'roles/secretmanager.secretAccessor','members':[]};p.setdefault('bindings',[]).append(b)
if member not in b['members']:b['members'].append(member);api(secret+':setIamPolicy',{'policy':p});print('Runtime secret access configured.',flush=True)
source=pathlib.Path(__file__).resolve().parents[1];buf=io.BytesIO()
with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
 for name in ['package.json','package-lock.json','index.js','core.js','feeds.js','calendar.js','market-calendar.json','signals.js','stripe-catalog.json']:z.write(source/name,name)
base='https://cloudfunctions.googleapis.com/v1/'
for name,collection in [('captureInstitutionalIndex','indexcandidatesposts/{id}'),('captureInstitutionalOption','posts/{id}'),('invalidateInstitutionalOptionPost','insightOptions/{id}'),('invalidateInstitutionalReply','posts/{postId}/comments/{id}'),('invalidateInstitutionalOptionReply','insightOptions/{postId}/comments/{id}'),('captureInstitutionalStock','stocksToBuyAnalyst'),('captureInstitutionalUltra','ultra/{id}'),('captureInstitutionalSmartMoney','adminMarketRecaps/smartMoney/articles/{id}'),('captureInstitutionalEarnings','adminSignalSources/earningsPrediction/snapshots/lastGood'),('captureInstitutionalUnusual','optionsActivity/intelligence'),('captureInstitutionalPublisher','adminSignalSources/institutionalApiV1/publishers/{id}'),('mirrorInstitutionalRumor','rumors/{id}'),('institutionalSignalsApi',None),('institutionalAccount',None)]:
 if len(sys.argv)>1 and name not in sys.argv[1:]:continue
 resource=LOC+'/functions/'+name
 upload=api(base+LOC+'/functions:generateUploadUrl',{})['uploadUrl']
 urllib.request.urlopen(urllib.request.Request(upload,data=buf.getvalue(),headers={'Content-Type':'application/zip','x-goog-content-length-range':'0,104857600'},method='PUT'),timeout=90).read()
 config={'name':resource,'entryPoint':name,'runtime':'nodejs22','sourceUploadUrl':upload,'serviceAccountEmail':SA,'availableMemoryMb':512 if collection else 256,'timeout':'540s' if collection else '60s','maxInstances':3 if collection else 5}
 if collection and '/' not in collection:collection+='/{id}'
 if collection:config['eventTrigger']={'eventType':'providers/cloud.firestore/eventTypes/document.write','resource':f'projects/{P}/databases/(default)/documents/{collection}','service':'firestore.googleapis.com','failurePolicy':{'retry':{}}}
 else:config.update(httpsTrigger={'securityLevel':'SECURE_ALWAYS'},secretEnvironmentVariables=[{'key':'INSTITUTIONAL_STRIPE_KEY','projectId':P,'secret':'firestore-stripe-payments-STRIPE_API_KEY','version':'latest'}])
 existing=api(base+LOC+'/functions').get('functions',[])
 if any(f['name']==resource for f in existing):op=api(base+resource+'?updateMask=sourceUploadUrl,runtime,secretEnvironmentVariables,availableMemoryMb,timeout',config,'PATCH')
 else:op=api(base+LOC+'/functions',config,'POST')
 print('Deploying '+name,flush=True)
 while not op.get('done'):time.sleep(10);op=api(base+op['name'])
 if op.get('error'):raise RuntimeError(str(op['error']))
 if not collection:
  policy=api(base+resource+':getIamPolicy');bindings=policy.setdefault('bindings',[])
  if not any(b['role']=='roles/cloudfunctions.invoker' and 'allUsers' in b['members'] for b in bindings):bindings.append({'role':'roles/cloudfunctions.invoker','members':['allUsers']});api(base+resource+':setIamPolicy',{'policy':policy})
 print('Active '+name,flush=True)
