"""Remove one disclosure section from deployed HTML and hydration data, without rebuilding."""
import concurrent.futures, hashlib, json, re, shutil, subprocess
from pathlib import Path
BASE='https://www.stockstobuynow.ai'
OUT=Path('legal-out')
TARGET='/legal/investment-return-calculations/'
if OUT.exists(): shutil.rmtree(OUT)
OUT.mkdir()
def fetch(path):
 return subprocess.check_output(['curl','--fail','--silent','--show-error','--retry','3',BASE+path])
def save(path,data):
 dest=OUT/path.lstrip('/')
 if path.endswith('/'):dest=dest/'index.html'
 dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
paths=['/legal/']+['/legal/'+p['slug']+'/' for p in json.load(open('data/legal-disclosures.json'))]+['/sitemaps/legal.xml']
original={p:fetch(p) for p in paths}
assets=set()
for p,b in original.items():
 save(p,b)
 assets.update(re.findall(r'(?:src|href)="(/_legal-assets/[^"?]+)"',b.decode()))
seen=set()
while assets-seen:
 batch=sorted(assets-seen);seen.update(batch)
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool: results=list(pool.map(fetch,batch))
 for p,b in zip(batch,results):
  save(p,b)
  if not p.endswith(('.js','.css')):continue
  s=b.decode()
  assets.update('/_legal-assets/_next/'+x for x in re.findall(r'["\'](static/(?:chunks|css|media)/[^"\']+\.(?:js|css|woff2?|ttf))["\']',s))
  assets.update('/_legal-assets/_next/static/media/'+x for x in re.findall(r'\.\./media/([^\s)"\']+)',s))
  if '/webpack-' in p:
   match=re.search(r'\.u=function\(e\)\{return"static/chunks/"\+\(\((\{.*?\})\)\[e\]\|\|e\)\+"\."\+\((\{.*?\})\)\[e\]\+"\.js"',s)
   assert match,'Unrecognized webpack mapping; abort rather than omit assets'
   parse=lambda t:json.loads(re.sub(r'(?<=[{,])(\d+):',r'"\1":',t))
   names,hashes=map(parse,match.groups())
   assets.update('/_legal-assets/_next/static/chunks/'+names.get(k,k)+'.'+v+'.js' for k,v in hashes.items())
html=original[TARGET].decode()
pattern=r'<section id="section-(\d+)"[^>]*><h2>Options results</h2><p>Option result cards compare.*?</p></section>'
m=re.search(pattern,html);assert m,'Expected section not found; abort'
removed=int(m[1]);html=html[:m.start()]+html[m.end():]
html,n=re.subn(r'<a href="#section-'+str(removed)+r'">Options results</a>','',html);assert n==1
html=re.sub(r'(id="section-|href="#section-)(\d+)(")',lambda m:m[1]+str(int(m[2])-(int(m[2])>removed))+m[3],html)
assert 'Option result cards compare' not in html
save(TARGET,html.encode())
changed=[]
for p in sorted(seen):
 if not p.endswith('.js'):continue
 dest=OUT/p.lstrip('/');s=dest.read_text()
 s,n=re.subn(r'\["Options results","Option result cards compare[^\n]*?"\],','',s)
 if n:
  dest.write_text(s);changed.append(p)
assert len(changed)==1,changed
for p,b in original.items():
 if p!=TARGET:
  dest=OUT/p.lstrip('/')
  if p.endswith('/'):dest=dest/'index.html'
  assert dest.read_bytes()==b,'Unrelated page changed: '+p
report={'page':TARGET,'assets':changed,'preserved':{p:hashlib.sha256(b).hexdigest() for p,b in original.items() if p!=TARGET}}
Path('/tmp/legal-patch-report.json').write_text(json.dumps(report))
print('Patched one page and its hydration data; preserved all other legal pages byte-for-byte. Assets:',len(seen))
