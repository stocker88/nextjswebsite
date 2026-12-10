"""Add the isolated Leopold page/assets while preserving deployed modules and assets."""
import tempfile,base64,os,json,urllib.request,email.parser,email.policy,uuid,pathlib,gzip,mimetypes,subprocess,re,hashlib
root=pathlib.Path(__file__).resolve().parents[2]
base='https://api.cloudflare.com/client/v4/accounts/'+os.environ['CLOUDFLARE_ACCOUNT_ID']+'/workers/scripts/stockstobuynow-research'
def req(path='',data=None,ctype=None):
 return urllib.request.urlopen(urllib.request.Request(base+path,data=data,headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],**({'Content-Type':ctype} if ctype else {})}),timeout=90)
def api(path):
 d=json.load(req(path));assert d['success'];return d['result']
settings=api('/settings')
assert any(b.get('type')=='assets' and b.get('name')=='ASSETS' for b in settings['bindings']),'Missing assets binding'
assert all(b.get('type') in ['assets','service'] for b in settings['bindings']),'Unexpected binding type requires review'
print('Preserving existing binding names:',[b['name'] for b in settings['bindings']])
service=base.replace('/scripts/','/services/');
service_info=json.load(urllib.request.urlopen(urllib.request.Request(service,headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN']}),timeout=60));assert service_info['success']
environment=service_info['result']['default_environment']['environment']
r=urllib.request.urlopen(urllib.request.Request(service+'/environments/'+environment+'/content/v2',headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN']}),timeout=90);body=r.read();ctype=r.headers.get('Content-Type','');entry=r.headers.get('cf-entrypoint');parts=[]
m=email.parser.BytesParser(policy=email.policy.default).parsebytes(('Content-Type: '+ctype+'\r\nMIME-Version: 1.0\r\n\r\n').encode()+body)
if m.is_multipart():
 for p in m.iter_parts():parts.append((p.get_param('name',header='content-disposition') or p.get_filename(),p.get_payload(decode=True),p.get_content_type()))
else:entry=entry or 'previous.mjs';parts=[(entry,body,ctype.split(';')[0])]
if not entry:
 candidates=[n for n,b,t in parts if 'javascript' in t];assert len(candidates)==1;entry=candidates[0]
assert entry in [n for n,b,t in parts]
fixed=[]
for n,b,t in parts:
 if 'javascript' in t or n.endswith(('.mjs','.js')):
  subprocess.run(['node','--input-type=module','--check'],input=b,check=True,capture_output=True)
  if n==entry:assert re.search(rb'export\s*(?:default|\{[^}]*\bdefault\b)',b),'Entry has no default export'
  t='application/javascript+module'
 fixed.append((n,b,t))
parts=fixed
# Replacing this exact overlay on repeat runs avoids building wrapper chains.
old=[b.decode() for n,b,t in parts if n=='stock-directory-overlay.mjs']
if old:
 match=re.search(r'import previous from ("[^"\n]+")',old[0]);assert match
 entry=json.loads(match[1]).removeprefix('./')
 parts=[p for p in parts if p[0]!='stock-directory-overlay.mjs' and not p[0].startswith('stock-directory-file-')]
files=[root/'stock-profiles-out/stocks/index.html'];assert all(f.is_file() for f in files)
imports=[];routes={};receipt={}
for i,f in enumerate(files):
 route='/'+str(f.relative_to(root/'stock-profiles-out'));raw=f.read_bytes()
 if route.endswith('/index.html'):route=route.removesuffix('index.html')
 assert route in ['/stocks/']
 mime='text/html; charset=utf-8' if f.suffix=='.html' else (mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 name=f'stock-directory-file-{i}.mjs';imports.append(f'import file{i} from "./{name}";');parts.append((name,('export default '+json.dumps(base64.b64encode(gzip.compress(raw,mtime=0)).decode())+';').encode(),'application/javascript+module'));routes[route]=[i,mime];receipt[route]=hashlib.sha256(raw).hexdigest()
wrapper='import previous from '+json.dumps('./'+entry)+';\n'+'\n'.join(imports)+'\nconst files=['+','.join('file'+str(i) for i in range(len(files)))+'];\nconst routes='+json.dumps(routes)+''';
export default {...previous,async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(['/stocks'].includes(url.pathname)){url.pathname+='/';return Response.redirect(url.toString(),308);}
 const item=routes[url.pathname];
 if(item){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});return new Response(request.method==='HEAD'?null:new Response(Uint8Array.from(atob(files[item[0]]),c=>c.charCodeAt(0))).body.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':item[1],'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}});}
 return previous.fetch(request,env,ctx);
}};'''
subprocess.run(['node','--input-type=module','--check'],input=wrapper.encode(),check=True,capture_output=True)
# Exercise the exact module graph before upload, including preserved PDF handling.
with tempfile.TemporaryDirectory() as temp:
 for n,b,t in parts+[('stock-directory-overlay.mjs',wrapper.encode(),'application/javascript+module')]:
  dest=pathlib.Path(temp)/n;assert dest.resolve().is_relative_to(pathlib.Path(temp));dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
 test="""import handler from './stock-directory-overlay.mjs';
 globalThis.fetch=async()=>new Response('%PDF-test',{headers:{'Content-Type':'application/pdf'}});
 const env={ASSETS:{fetch:async()=>new Response('existing-assets')}};
 const pdf=await handler.fetch(new Request('https://www.stockstobuynow.ai/downloads/situational-awareness-letter-5-q3-2026.pdf'),env,{});
 if(!(await pdf.text()).startsWith('%PDF-'))throw new Error('PDF handler failed');
 for(const route of ['/stocks/']){
 const page=await handler.fetch(new Request('https://www.stockstobuynow.ai'+route),env,{});
 const html=await page.text();if(!html.includes('Anthropic')||!html.includes('stock-profiles-v1'))throw new Error('Footer verification failed '+route);
 }
 for(const path of ['/untouched-test/','/stocks/aapl/','/stocks/aapl/forecast/','/stocks-to-buy/']){
 const other=await handler.fetch(new Request('https://www.stockstobuynow.ai'+path),env,{});
 if(await other.text()!=='existing-assets')throw new Error('Existing asset handler failed '+path);
 }
 for(const route of ['/stocks/?q=Anthropic','/stocks/?q=ANT']){const r=await handler.fetch(new Request('https://www.stockstobuynow.ai'+route),env,{});if(!(await r.text()).includes('Anthropic'))throw Error('Query directory failed');}
 console.log('Preflight passed: directory queries, PDF and unchanged fallback');
 """
 (pathlib.Path(temp)/'check.mjs').write_text(test);subprocess.run(['node',str(pathlib.Path(temp)/'check.mjs')],check=True)

meta={k:v for k,v in settings.items() if k in ['bindings','compatibility_date','compatibility_flags','limits','observability','placement','tail_consumers','logpush']}
meta.update(main_module='stock-directory-overlay.mjs',keep_assets=True,annotations={'workers/message':'Refresh only the stock directory including Anthropic; preserve all routes, assets and other handlers'})
asset_config=dict(settings.get('assets',{}).get('config',{}))
asset_config.setdefault('html_handling','auto-trailing-slash')
asset_config.setdefault('not_found_handling','404-page')
existing=asset_config.get('run_worker_first',False)
if existing is not True:
 asset_config['run_worker_first']=list(dict.fromkeys((existing if isinstance(existing,list) else [])+['/stocks*']))
meta['assets']={'config':asset_config}
parts=[('metadata',json.dumps(meta).encode(),'application/json')]+parts+[('stock-directory-overlay.mjs',wrapper.encode(),'application/javascript+module')]
assert sum(len(b) for n,b,t in parts)<10_000_000,'Worker module size limit'
boundary=uuid.uuid4().hex;chunks=[]
for n,b,t in parts:
 chunks += [('--'+boundary+'\r\nContent-Disposition: form-data; name="'+n+'"; filename="'+n+'"\r\nContent-Type: '+t+'\r\n\r\n').encode(),b,b'\r\n']
chunks += [('--'+boundary+'--\r\n').encode()]
old=api('/deployments');(root/'stock-directory-before.json').write_text(json.dumps(old))
request=urllib.request.Request(base,data=b''.join(chunks),method='PUT',headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':'multipart/form-data; boundary='+boundary})
r=json.load(urllib.request.urlopen(request,timeout=90));assert r['success']
print('Directly published company overlay; preserved all existing assets and modules')
