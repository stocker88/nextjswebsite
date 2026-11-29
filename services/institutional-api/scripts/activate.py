"""Enable the feed only after permission, deployment and authentication checks pass."""
import json,subprocess,urllib.request,urllib.error,datetime
P='stocker-fcda2';token=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
key=subprocess.check_output(['gcloud','secrets','versions','access','latest','--secret=firestore-stripe-payments-STRIPE_API_KEY','--project='+P],text=True).strip()
r=urllib.request.urlopen(urllib.request.Request('https://api.stripe.com/v1/invoices?limit=1',headers={'Authorization':'Bearer '+key}));json.load(r)
base='https://us-central1-'+P+'.cloudfunctions.net/'
for name,data in [('institutionalSignalsApi/v1/events',None),('institutionalAccount',{'data':{'action':'issue-key'}})]:
 try:
  urllib.request.urlopen(urllib.request.Request(base+name,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'}));raise RuntimeError('Unexpected anonymous access')
 except urllib.error.HTTPError as e:
  if e.code!=401:raise
for name in ['captureInstitutionalStock','captureInstitutionalOption','captureInstitutionalOptionFeed','institutionalSignalsApi','institutionalAccount']:
 req=urllib.request.Request(f'https://cloudfunctions.googleapis.com/v1/projects/{P}/locations/us-central1/functions/{name}',headers={'Authorization':'Bearer '+token,'x-goog-user-project':P})
 assert json.load(urllib.request.urlopen(req))['status']=='ACTIVE',name
url=f'https://firestore.googleapis.com/v1/projects/{P}/databases/(default)/documents/adminSignalSources/institutionalApiV1?updateMask.fieldPaths=enabled&updateMask.fieldPaths=activatedAt'
body={'fields':{'enabled':{'booleanValue':True},'activatedAt':{'timestampValue':datetime.datetime.now(datetime.timezone.utc).isoformat()}}}
req=urllib.request.Request(url,data=json.dumps(body).encode(),headers={'Authorization':'Bearer '+token,'x-goog-user-project':P,'Content-Type':'application/json'},method='PATCH')
x=json.load(urllib.request.urlopen(req));assert x['fields']['enabled']['booleanValue'] is True
print('Institutional feed and checkout enabled; no customer charged.')
