"""Publish the notification reader while preserving other deployed pages and assets."""
import tempfile,base64,os,json,urllib.request,email.parser,email.policy,uuid,pathlib,gzip,mimetypes,subprocess,re,hashlib
root=pathlib.Path(__file__).resolve().parents[2]
base='https://api.cloudflare.com/client/v4/accounts/'+os.environ['CLOUDFLARE_ACCOUNT_ID']+'/workers/scripts/stockstobuynow-homepages'
def req(path='',data=None,ctype=None):
 return urllib.request.urlopen(urllib.request.Request(base+path,data=data,headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],**({'Content-Type':ctype} if ctype else {})}),timeout=90)
def api(path):
 d=json.load(req(path));assert d['success'];return d['result']
settings=api('/settings');print('Current asset routing:',settings.get('assets'));print('Current deployment:',api('/deployments')); assert any(b.get('type')=='assets' and b.get('name')=='ASSETS' for b in settings['bindings']),'Missing assets binding'
current_deployments=api('/deployments')
for deployment in current_deployments.get('deployments',[])[:1]:
 for version in deployment.get('versions',[]):
  detail=api('/versions/'+version['version_id'])
  print('Active version resources:',json.dumps({k:v for k,v in detail.get('resources',{}).items() if k in ['script','script_runtime','assets']}))
router_base=base.replace('stockstobuynow-homepages','stockstobuynow-notification-reader')
router_settings=json.load(urllib.request.urlopen(urllib.request.Request(router_base+'/settings',headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN']}),timeout=60))
print('Reader service bindings:',[b for b in router_settings.get('result',{}).get('bindings',[]) if b.get('type')=='service'])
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
from overlay_graph import detach_overlay
parts,entry=detach_overlay(parts,entry,'notification-page-overlay.mjs')
parts=[p for p in parts if not p[0].startswith('notification-page-file-')]
files=sorted(p for p in (root/'notification-page-out').rglob('*') if p.is_file());assert files
imports=[];routes={};receipt={}
for i,f in enumerate(files):
 route='/'+str(f.relative_to(root/'notification-page-out'));raw=f.read_bytes()
 if route.endswith('/index.html'):route=route.removesuffix('index.html')
 assert route=='/notification-post/' or route.startswith('/_core-language-assets/notification-reader/')
 mime='text/html; charset=utf-8' if f.suffix=='.html' else (mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
 name=f'notification-page-file-{i}.mjs';imports.append(f'import file{i} from "./{name}";');parts.append((name,('export default '+json.dumps(base64.b64encode(gzip.compress(raw,mtime=0)).decode())+';').encode(),'application/javascript+module'));routes[route]=[i,mime];receipt[route]=hashlib.sha256(raw).hexdigest()
wrapper='import previous from '+json.dumps('./'+entry)+';\n'+'\n'.join(imports)+'\nconst files=['+','.join('file'+str(i) for i in range(len(files)))+'];\nconst routes='+json.dumps(routes)+''';
export default {...previous,async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname==='/notification-post'){url.pathname+='/';return Response.redirect(url.toString(),308);}
 const item=routes[url.pathname];
 if(item){if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});return new Response(request.method==='HEAD'?null:new Response(Uint8Array.from(atob(files[item[0]]),c=>c.charCodeAt(0))).body.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':item[1],'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}});}
 return previous.fetch(request,env,ctx);
}};'''
subprocess.run(['node','--input-type=module','--check'],input=wrapper.encode(),check=True,capture_output=True)
# Exercise the exact module graph before upload, including preserved PDF handling.
with tempfile.TemporaryDirectory() as temp:
 for n,b,t in parts+[('notification-page-overlay.mjs',wrapper.encode(),'application/javascript+module')]:
  dest=pathlib.Path(temp)/n;assert dest.resolve().is_relative_to(pathlib.Path(temp));dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
 test='import baseline from '+json.dumps('./'+entry)+';\n'+"""import handler from './notification-page-overlay.mjs';
 globalThis.fetch=async()=>new Response('%PDF-test',{headers:{'Content-Type':'application/pdf'}});
 const env={ASSETS:{fetch:async()=>new Response('existing-assets')}};
 const page=await handler.fetch(new Request('https://www.stockstobuynow.ai/notification-post/'),env,{});
 if(!(await page.text()).includes('__NEXT_DATA__'))throw new Error('Reader HTML failed');
 const home=await handler.fetch(new Request('https://www.stockstobuynow.ai/'),env,{});
 const before=await baseline.fetch(new Request('https://www.stockstobuynow.ai/'),env,{});
 if(home.status!==before.status||await home.text()!==await before.text())throw new Error('Existing homepage handler changed');
 const untouched=await handler.fetch(new Request('https://www.stockstobuynow.ai/untouched-test/'),env,{});
 if(await untouched.text()!=='existing-assets')throw new Error('Existing asset fallback changed');
 console.log('Preflight passed: research page, PDF proxy and existing assets');
 """
 (pathlib.Path(temp)/'check.mjs').write_text(test);subprocess.run(['node',str(pathlib.Path(temp)/'check.mjs')],check=True)

meta={k:v for k,v in settings.items() if k in ['bindings','compatibility_date','compatibility_flags','limits','observability','placement','tail_consumers','logpush']}
config=dict(settings.get('assets',{}).get('config',{}))
existing=config.get('run_worker_first',False)
if existing is not True: config['run_worker_first']=list(dict.fromkeys((existing if isinstance(existing,list) else [])+['/notification-post','/notification-post/','/_core-language-assets/notification-reader/*']))
meta['assets']={'config':config}
meta.update(main_module='notification-page-overlay.mjs',keep_assets=True,annotations={'workers/message':'Publish notification reader and isolated assets only'})
parts=[('metadata',json.dumps(meta).encode(),'application/json')]+parts+[('notification-page-overlay.mjs',wrapper.encode(),'application/javascript+module')]
assert sum(len(b) for n,b,t in parts)<10_000_000,'Worker module size limit'
boundary=uuid.uuid4().hex;chunks=[]
for n,b,t in parts:
 chunks += [('--'+boundary+'\r\nContent-Disposition: form-data; name="'+n+'"; filename="'+n+'"\r\nContent-Type: '+t+'\r\n\r\n').encode(),b,b'\r\n']
chunks += [('--'+boundary+'--\r\n').encode()]
old=api('/deployments');(root/'notification-page-before.json').write_text(json.dumps(old))
r=json.load(req('/versions',b''.join(chunks),'multipart/form-data; boundary='+boundary));assert r['success'];version=r['result']['id']
r=json.load(req('/deployments',json.dumps({'strategy':'percentage','versions':[{'version_id':version,'percentage':100}]}).encode(),'application/json'));assert r['success']
print('Resulting asset routing:',api('/settings').get('assets'))
(root/'notification-page-receipt.json').write_text(json.dumps({'version':version,'files':receipt},indent=2));print('Published page and its assets; preserved previous handlers, routes and static assets:',version)
