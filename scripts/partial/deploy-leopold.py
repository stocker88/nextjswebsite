"""Add the isolated Leopold page/assets while preserving deployed modules and assets."""
import tempfile,base64,os,json,urllib.request,email.parser,email.policy,uuid,pathlib,gzip,mimetypes,subprocess,re,hashlib
root=pathlib.Path(__file__).resolve().parents[2]
base='https://api.cloudflare.com/client/v4/accounts/'+os.environ['CLOUDFLARE_ACCOUNT_ID']+'/workers/scripts/stockstobuynow-research'
def req(path='',data=None,ctype=None):
 return urllib.request.urlopen(urllib.request.Request(base+path,data=data,headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],**({'Content-Type':ctype} if ctype else {})}),timeout=90)
def api(path):
 d=json.load(req(path));assert d['success'];return d['result']
settings=api('/settings');assert settings['bindings']==[{'type':'assets','name':'ASSETS'}],'Unexpected bindings'
# Recover from the pinned working deployment using version-controlled handlers.
# Cloudflare content download fails for this service; do not overwrite a newer release.
deployments=api('/deployments');active=deployments['deployments'][0]['versions']
assert active==[{'version_id':'844bdbe0-e183-455c-a1e2-20c7ebe1babf','percentage':100}], 'Live version changed; review before rebuilding handlers'
parts=[(p.name,p.read_bytes(),'application/javascript+module') for p in [root/'worker/prediction-data.mjs',root/'worker/editorial-pages.mjs']]
# The checked-in editorial HTML must match production before replacing its wrapper.
editorial=json.loads((root/'worker/editorial-pages.mjs').read_text().removeprefix('export default ').strip().removesuffix(';'))
for route,html in editorial.items():
 live=subprocess.check_output(['curl','--compressed','-fsSL','--retry','3','https://www.stockstobuynow.ai'+route])
 assert live==html.encode(), 'Existing editorial page differs: '+route
pdf=json.loads((root/'data/editorial/aschenbrenner-article.json').read_text())['pdf']
entry='preserved-pdf.mjs'
proxy="""import previous from './prediction-data.mjs';
const pdfPath=PDF_PATH;const pdfSource=PDF_SOURCE;
export default {...previous,async fetch(request,env,ctx){
 if(new URL(request.url).pathname!==pdfPath)return previous.fetch(request,env,ctx);
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
 const headers=new Headers();for(const k of ['Range','If-Range'])if(request.headers.has(k))headers.set(k,request.headers.get(k));
 const upstream=await fetch(pdfSource,{method:request.method,headers});
 const out=new Headers(upstream.headers);out.set('Content-Type','application/pdf');out.set('Content-Disposition','inline; filename="Situational-Awareness-Letter-5-Q3-2026.pdf"');out.set('X-Content-Type-Options','nosniff');out.set('Cache-Control','public, max-age=3600');
 return new Response(upstream.body,{status:upstream.status,headers:out});
}};""".replace('PDF_PATH',json.dumps(pdf['path'])).replace('PDF_SOURCE',json.dumps(pdf['sourceUrl']))
parts.append((entry,proxy.encode(),'application/javascript+module'))
fixed=[]
for n,b,t in parts:
 if 'javascript' in t or n.endswith(('.mjs','.js')):
  subprocess.run(['node','--input-type=module','--check'],input=b,check=True,capture_output=True)
  if n==entry:assert re.search(rb'export\s*(?:default|\{[^}]*\bdefault\b)',b),'Entry has no default export'
  t='application/javascript+module'
 fixed.append((n,b,t))
parts=fixed
# Replacing this exact overlay on repeat runs avoids building wrapper chains.
old=[b.decode() for n,b,t in parts if n=='leopold-overlay.mjs']
if old:
 match=re.search(r'import previous from ("[^"\n]+")',old[0]);assert match
 entry=json.loads(match[1]).removeprefix('./')
 parts=[p for p in parts if p[0]!='leopold-overlay.mjs' and not p[0].startswith('leopold-file-')]
files=sorted(p for p in (root/'leopold-out').rglob('*') if p.is_file());assert files
imports=[];routes={};receipt={}
for i,f in enumerate(files):
 route='/'+str(f.relative_to(root/'leopold-out'));raw=f.read_bytes()
 if route.endswith('/index.html'):route=route.removesuffix('index.html')
 assert route=='/research/leopold-aschenbrenner/' or route.startswith('/_leopold-assets/') or route=='/sitemaps/leopold-research.xml'
 mime='text/html; charset=utf-8' if f.suffix=='.html' else (mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 name=f'leopold-file-{i}.mjs';imports.append(f'import file{i} from "./{name}";');parts.append((name,('export default '+json.dumps(base64.b64encode(gzip.compress(raw,mtime=0)).decode())+';').encode(),'application/javascript+module'));routes[route]=[i,mime];receipt[route]=hashlib.sha256(raw).hexdigest()
wrapper='import previous from '+json.dumps('./'+entry)+';\n'+'\n'.join(imports)+'\nconst files=['+','.join('file'+str(i) for i in range(len(files)))+'];\nconst routes='+json.dumps(routes)+''';
export default {...previous,async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname==='/research/leopold-aschenbrenner'){url.pathname+='/';return Response.redirect(url.toString(),308);}
 const item=routes[url.pathname];
 if(item){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});return new Response(request.method==='HEAD'?null:new Response(Uint8Array.from(atob(files[item[0]]),c=>c.charCodeAt(0))).body.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':item[1],'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}});}
 return previous.fetch(request,env,ctx);
}};'''
subprocess.run(['node','--input-type=module','--check'],input=wrapper.encode(),check=True,capture_output=True)
# Exercise the exact module graph before upload, including preserved PDF handling.
with tempfile.TemporaryDirectory() as temp:
 for n,b,t in parts+[('leopold-overlay.mjs',wrapper.encode(),'application/javascript+module')]:
  dest=pathlib.Path(temp)/n;assert dest.resolve().is_relative_to(pathlib.Path(temp));dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
 test="""import handler from './leopold-overlay.mjs';
 globalThis.fetch=async()=>new Response('%PDF-test',{headers:{'Content-Type':'application/pdf'}});
 const env={ASSETS:{fetch:async()=>new Response('existing-assets')}};
 const pdf=await handler.fetch(new Request('https://www.stockstobuynow.ai/downloads/situational-awareness-letter-5-q3-2026.pdf'),env,{});
 if(!(await pdf.text()).startsWith('%PDF-'))throw new Error('PDF handler failed');
 const page=await handler.fetch(new Request('https://www.stockstobuynow.ai/research/leopold-aschenbrenner/'),env,{});
 if(!(await page.text()).includes('<h1'))throw new Error('Research HTML failed');
 const home=await handler.fetch(new Request('https://www.stockstobuynow.ai/'),env,{});
 if(await home.text()!=='existing-assets')throw new Error('Existing asset handler failed');
 console.log('Preflight passed: research page, PDF proxy and existing assets');
 """
 (pathlib.Path(temp)/'check.mjs').write_text(test);subprocess.run(['node',str(pathlib.Path(temp)/'check.mjs')],check=True)

meta={k:v for k,v in settings.items() if k in ['bindings','compatibility_date','compatibility_flags','limits','observability','placement','tail_consumers','logpush']}
meta.update(main_module='leopold-overlay.mjs',keep_assets=True,annotations={'workers/message':'Publish reviewed Leopold research page, isolated assets and sitemap only'})
parts=[('metadata',json.dumps(meta).encode(),'application/json')]+parts+[('leopold-overlay.mjs',wrapper.encode(),'application/javascript+module')]
assert sum(len(b) for n,b,t in parts)<10_000_000,'Worker module size limit'
boundary=uuid.uuid4().hex;chunks=[]
for n,b,t in parts:
 chunks += [('--'+boundary+'\r\nContent-Disposition: form-data; name="'+n+'"; filename="'+n+'"\r\nContent-Type: '+t+'\r\n\r\n').encode(),b,b'\r\n']
chunks += [('--'+boundary+'--\r\n').encode()]
old=api('/deployments');(root/'leopold-before.json').write_text(json.dumps(old))
r=json.load(req('/versions',b''.join(chunks),'multipart/form-data; boundary='+boundary));assert r['success'];version=r['result']['id']
r=json.load(req('/deployments',json.dumps({'strategy':'percentage','versions':[{'version_id':version,'percentage':100}]}).encode(),'application/json'));assert r['success']
(root/'leopold-receipt.json').write_text(json.dumps({'version':version,'files':receipt},indent=2));print('Published page and its assets; preserved previous handlers, routes and static assets:',version)
