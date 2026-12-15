"""Publish only news, briefings, catalysts and discovery; preserve other services."""
import tempfile,base64,os,json,urllib.request,urllib.error,email.parser,email.policy,uuid,pathlib,gzip,mimetypes,subprocess,re,hashlib,time
root=pathlib.Path(__file__).resolve().parents[2]
base='https://api.cloudflare.com/client/v4/accounts/'+os.environ['CLOUDFLARE_ACCOUNT_ID']+'/workers/scripts/stockstobuynow-research'
def req(path='',data=None,ctype=None):
 return urllib.request.urlopen(urllib.request.Request(base+path,data=data,headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],**({'Content-Type':ctype} if ctype else {})}),timeout=90)
def api(path):
 d=json.load(req(path));assert d['success'];return d['result']
settings=api('/settings');assert any(b.get('type')=='assets' and b.get('name')=='ASSETS' for b in settings['bindings']),'Missing assets binding'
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
# Replace only our own prior wrapper when this workflow repeats.
from overlay_graph import detach_overlay
parts,entry=detach_overlay(parts,entry,'mover-news-overlay.mjs')
wrapper='import previous from '+json.dumps('./'+entry)+""";
export default {...previous,async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname==='/news'||url.pathname.startsWith('/news/')||url.pathname==='/catalysts'||url.pathname.startsWith('/catalysts/')||['/sitemap.xml','/sitemaps/en-1.xml','/news-sitemap.xml'].includes(url.pathname)||url.pathname.startsWith('/_mover-news-assets/'))return env.MOVER_NEWS.fetch(request);
 return previous.fetch(request,env,ctx);
}};"""
subprocess.run(['node','--input-type=module','--check'],input=wrapper.encode(),check=True,capture_output=True)
with tempfile.TemporaryDirectory() as temp:
 for n,b,t in parts+[('mover-news-overlay.mjs',wrapper.encode(),'application/javascript+module')]:
  dest=pathlib.Path(temp)/n;assert dest.resolve().is_relative_to(pathlib.Path(temp));dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
 test="""import handler from './mover-news-overlay.mjs';
const env={MOVER_NEWS:{fetch:async()=>new Response('news')},ASSETS:{fetch:async()=>new Response('existing')}};
for(const p of ['/news','/news/','/news/article/','/news/briefings/recap/','/catalysts/preview/','/sitemap.xml','/sitemaps/en-1.xml','/news-sitemap.xml','/_mover-news-assets/_next/test.js']){if(await (await handler.fetch(new Request('https://www.stockstobuynow.ai'+p),env,{})).text()!=='news')throw Error('Missing news route');}
if(await (await handler.fetch(new Request('https://www.stockstobuynow.ai/untouched-test/'),env,{})).text()!=='existing')throw Error('Changed fallback');
"""
 (pathlib.Path(temp)/'check.mjs').write_text(test);subprocess.run(['node',str(pathlib.Path(temp)/'check.mjs')],check=True)
meta={k:v for k,v in settings.items() if k in ['bindings','compatibility_date','compatibility_flags','limits','observability','placement','tail_consumers','logpush']}
meta['bindings']=[b for b in settings['bindings'] if b.get('name')!='MOVER_NEWS']+[{'type':'service','name':'MOVER_NEWS','service':'stockstobuynow-mover-news'}]
meta.update(main_module='mover-news-overlay.mjs',keep_assets=True,annotations={'workers/message':'Publish reviewed mover news through a service binding'})
asset_config=dict(settings.get('assets',{}).get('config',{}))
asset_config.setdefault('html_handling','auto-trailing-slash')
asset_config.setdefault('not_found_handling','404-page')
existing=asset_config.get('run_worker_first',False)
if existing is not True:
 asset_config['run_worker_first']=list(dict.fromkeys((existing if isinstance(existing,list) else [])+['/news','/news/*','/catalysts','/catalysts/*','/sitemap.xml','/sitemaps/en-1.xml','/news-sitemap.xml','/_mover-news-assets/*']))
meta['assets']={'config':asset_config}
parts=[('metadata',json.dumps(meta).encode(),'application/json')]+parts+[('mover-news-overlay.mjs',wrapper.encode(),'application/javascript+module')]
assert sum(len(b) for n,b,t in parts)<10_000_000,'Worker module size limit'
boundary=uuid.uuid4().hex;chunks=[]
for n,b,t in parts:
 chunks += [('--'+boundary+'\r\nContent-Disposition: form-data; name="'+n+'"; filename="'+n+'"\r\nContent-Type: '+t+'\r\n\r\n').encode(),b,b'\r\n']
chunks += [('--'+boundary+'--\r\n').encode()]
old=api('/deployments');(root/'mover-news-before.json').write_text(json.dumps(old))
request=urllib.request.Request(base,data=b''.join(chunks),method='PUT',headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':'multipart/form-data; boundary='+boundary})
for attempt in range(4):
 try:
  with urllib.request.urlopen(request,timeout=90) as response:r=json.load(response)
  if not r.get('success'):raise RuntimeError('Cloudflare overlay PUT returned unsuccessful response: '+json.dumps(r)[:2000])
  break
 except urllib.error.HTTPError as exc:
  detail=exc.read(2000).decode('utf-8','replace')
  print(f'Cloudflare overlay PUT attempt {attempt+1} failed: HTTP {exc.code}: {detail}',flush=True)
  if exc.code<500 or attempt==3:raise
  time.sleep((2,5,10)[attempt])
print('Directly published mover news overlay; preserved all existing assets and modules')
