import os,json,urllib.request,email.parser,email.policy,uuid,pathlib,hashlib
root=pathlib.Path(__file__).resolve().parents[2];base='https://api.cloudflare.com/client/v4/accounts/'+os.environ['CLOUDFLARE_ACCOUNT_ID']+'/workers/scripts/stockstobuynow-research';token=os.environ['CLOUDFLARE_API_TOKEN']
def req(path='',data=None,ctype=None):
 r=urllib.request.Request(base+path,data=data,headers={'Authorization':'Bearer '+token,**({'Content-Type':ctype} if ctype else {})});return urllib.request.urlopen(r,timeout=60)
def api(path):
 d=json.load(req(path));assert d['success'];return d['result']
settings=api('/settings');bindings=settings.get('bindings',[])
assert bindings==[{'type':'assets','name':'ASSETS'}] or (len(bindings)==1 and bindings[0]['type']=='assets' and bindings[0]['name']=='ASSETS'), 'Unexpected bindings require review'
response=req();body=response.read();ctype=response.headers.get('Content-Type','');entry=response.headers.get('cf-entrypoint')
message=email.parser.BytesParser(policy=email.policy.default).parsebytes(('Content-Type: '+ctype+'\r\nMIME-Version: 1.0\r\n\r\n').encode()+body)
parts=[]
if message.is_multipart():
 for part in message.iter_parts():
  name=part.get_param('name',header='content-disposition') or part.get_filename();assert name;parts.append((name,part.get_payload(decode=True),part.get_content_type()))
else:
 assert 'javascript' in ctype;entry=entry or 'worker.js';parts=[(entry,body,'application/javascript+module')]
if not entry:
 js=[n for n,b,t in parts if 'javascript' in t];assert len(js)==1 or 'editorial-overlay.mjs' in js;entry='editorial-overlay.mjs' if 'editorial-overlay.mjs' in js else js[0]
assert entry in [n for n,b,t in parts], 'Unknown entry point'
print('Preserving deployed modules:',[n for n,b,t in parts]);print('Preserving all existing static assets')
manifest=json.load(open(root/'aschenbrenner-manifest.json'));pages={}
for path,digest in manifest.items():
 html=(root/'aschenbrenner-out'/path).read_text();assert hashlib.sha256(html.encode()).hexdigest()==digest;pages['/'+path.removesuffix('index.html')]=html
assert len(pages)==2
wrapper='import previous from '+json.dumps('./'+entry)+';\nconst pages='+json.dumps(pages)+';\nexport default {...previous, async fetch(request,env,ctx){const u=new URL(request.url);if(pages[u.pathname+"/"]){u.pathname+="/";return Response.redirect(u.toString(),308);}if(pages[u.pathname]){if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{Allow:"GET, HEAD"}});return new Response(request.method==="HEAD"?null:pages[u.pathname],{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=0, must-revalidate","X-Content-Type-Options":"nosniff"}});}return previous.fetch(request,env,ctx);}};'
existing=[b.decode() for n,b,t in parts if n=='editorial-overlay.mjs']
if existing:
 assert all(json.dumps(path) in existing[0] and json.dumps(html) in existing[0] for path,html in pages.items()),'Existing overlay differs; reconcile before editing'
 (root/'deployment-receipt.json').write_text(json.dumps({'alreadyDeployed':True,'deployments':api('/deployments')}))
 print('Exact reviewed pages already deployed; verification only')
 raise SystemExit(0)
# Downloaded JavaScript can be returned with a generic MIME type. Re-uploading
# that type can change module interpretation and make previous.fetch undefined.
# Refuse to publish an unverified module conversion over the production handler.
entry_type=next(t for n,b,t in parts if n==entry)
assert entry_type=='application/javascript+module', (
 'Cannot safely wrap the existing handler: downloaded entry MIME is '+entry_type+
 '. Validate its ES-module format before publishing; do not re-upload a generic JavaScript MIME type.'
)
meta={'main_module':'editorial-overlay.mjs','keep_assets':True,'bindings':bindings,'compatibility_date':settings['compatibility_date'],'compatibility_flags':settings.get('compatibility_flags',[]),'annotations':{'workers/message':'Add two reviewed editorial pages; retain deployed code and all existing assets'}}
for key in ['limits','observability','placement','tail_consumers','logpush']:
 if key in settings:meta[key]=settings[key]
parts=[('metadata',json.dumps(meta).encode(),'application/json')]+parts+[('editorial-overlay.mjs',wrapper.encode(),'application/javascript+module')]
boundary=uuid.uuid4().hex;chunks=[]
for n,b,t in parts:
 chunks+=[('--'+boundary+'\r\nContent-Disposition: form-data; name="'+n+'"; filename="'+n+'"\r\nContent-Type: '+t+'\r\n\r\n').encode(),b,b'\r\n']
chunks+=[('--'+boundary+'--\r\n').encode()]
old=api('/deployments');(root/'deployment-before.json').write_text(json.dumps(old));
r=json.load(req('/versions',b''.join(chunks),'multipart/form-data; boundary='+boundary));assert r['success'];version=r['result']['id'];print('Created version',version)
payload=json.dumps({'strategy':'percentage','versions':[{'version_id':version,'percentage':100}]}).encode();r=json.load(req('/deployments',payload,'application/json'));assert r['success'];print('Deployed two-page overlay; no static asset upload or route changes')
(root/'deployment-receipt.json').write_text(json.dumps({'versionId':version,'result':r['result'],'previous':old},indent=2))
