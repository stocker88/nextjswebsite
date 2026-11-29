import os,json,urllib.request,email.parser,email.policy,uuid,pathlib,hashlib,subprocess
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
 if not path.endswith('index.html'):continue
 html=(root/'aschenbrenner-out'/path).read_text();assert hashlib.sha256(html.encode()).hexdigest()==digest;pages['/'+path.removesuffix('index.html')]=html
assert len(pages)==2
wrapper='import previous from '+json.dumps('./'+entry)+';\nconst pages='+json.dumps(pages)+';\nexport default {...previous, async fetch(request,env,ctx){const u=new URL(request.url);if(pages[u.pathname+"/"]){u.pathname+="/";return Response.redirect(u.toString(),308);}if(pages[u.pathname]){if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{Allow:"GET, HEAD"}});return new Response(request.method==="HEAD"?null:pages[u.pathname],{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=0, must-revalidate","X-Content-Type-Options":"nosniff"}});}return previous.fetch(request,env,ctx);}};'
# Cloudflare may return ES modules with a generic JavaScript MIME type.
# Parse the exact downloaded code as ESM before preserving its module type.
normalized=[]
for name,content,mime in parts:
 if 'javascript' in mime or name.endswith(('.mjs','.js')):
  result=subprocess.run(['node','--input-type=module','--check'],input=content,capture_output=True)
  assert result.returncode==0,'Downloaded JavaScript is not valid ESM: '+name
  if name==entry:
   assert b'export' in content and b'default' in content,'Entry has no default ESM export'
  mime='application/javascript+module'
 normalized.append((name,content,mime))
parts=normalized
pdf=json.loads((root/'data/editorial/aschenbrenner-article.json').read_text())['pdf']
proxy="""const pdfPath=PDF_PATH;const pdfSource=PDF_SOURCE;
async function pdfResponse(request){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 const headers=new Headers();for(const k of ['Range','If-Range'])if(request.headers.has(k))headers.set(k,request.headers.get(k));
 const upstream=await fetch(pdfSource,{method:request.method,headers});
 const out=new Headers(upstream.headers);out.set('Content-Type','application/pdf');out.set('Content-Disposition','inline; filename="Situational-Awareness-Letter-5-Q3-2026.pdf"');out.set('X-Content-Type-Options','nosniff');out.set('Cache-Control','public, max-age=3600');
 return new Response(upstream.body,{status:upstream.status,headers:out});
}
""".replace('PDF_PATH',json.dumps(pdf['path'])).replace('PDF_SOURCE',json.dumps(pdf['sourceUrl']))
wrapper=wrapper.replace('export default {...previous, async fetch',proxy+'export default {...previous, async fetch').replace('const u=new URL(request.url);','const u=new URL(request.url);if(u.pathname===pdfPath)return pdfResponse(request);')
wrapper_name='letter-pdf-overlay-'+hashlib.sha256(wrapper.encode()).hexdigest()[:12]+'.mjs'
assert wrapper_name not in [n for n,b,t in parts],'Matching publication already present; verify instead of redeploying'
result=subprocess.run(['node','--input-type=module','--check'],input=wrapper.encode(),capture_output=True)
assert result.returncode==0,'Generated wrapper syntax failed'
meta={'main_module':wrapper_name,'keep_assets':True,'bindings':bindings,'compatibility_date':settings['compatibility_date'],'compatibility_flags':settings.get('compatibility_flags',[]),'annotations':{'workers/message':'Add branded investor letter PDF and download links; preserve deployed code and assets'}}
for key in ['limits','observability','placement','tail_consumers','logpush']:
 if key in settings:meta[key]=settings[key]
parts=[('metadata',json.dumps(meta).encode(),'application/json')]+parts+[(wrapper_name,wrapper.encode(),'application/javascript+module')]
boundary=uuid.uuid4().hex;chunks=[]
for n,b,t in parts:
 chunks+=[('--'+boundary+'\r\nContent-Disposition: form-data; name="'+n+'"; filename="'+n+'"\r\nContent-Type: '+t+'\r\n\r\n').encode(),b,b'\r\n']
chunks+=[('--'+boundary+'--\r\n').encode()]
old=api('/deployments');(root/'deployment-before.json').write_text(json.dumps(old));
r=json.load(req('/versions',b''.join(chunks),'multipart/form-data; boundary='+boundary));assert r['success'];version=r['result']['id'];print('Created version',version)
payload=json.dumps({'strategy':'percentage','versions':[{'version_id':version,'percentage':100}]}).encode();r=json.load(req('/deployments',payload,'application/json'));assert r['success'];print('Deployed two-page overlay; no static asset upload or route changes')
(root/'deployment-receipt.json').write_text(json.dumps({'versionId':version,'result':r['result'],'previous':old},indent=2))
