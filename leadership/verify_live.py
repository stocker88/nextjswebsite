import json,urllib.request,concurrent.futures,time,re
from pathlib import Path
P=Path(__file__).parent;M=json.loads((P/'production/manifest.json').read_text());base='https://www.stockstobuynow.ai'
def check(path):
 for attempt in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(base+path,headers={'User-Agent':'STBN-Leadership-Validation/1.0'}),timeout=35) as r:
    body=r.read().decode(errors='replace');status=r.status;edition=r.headers.get('X-Leadership-Edition')
   if path in M['pages']:
    assert status==200 and edition==M['date'] if not re.search(r'/\d{4}-\d{2}-\d{2}/',path) else status==200
    assert 'noindex' not in body
    assert 'href="'+base+path+'"' in body
    assert '<title>' in body and 'application/ld+json' in body
   return dict(path=path,status=status,edition=edition,ok=True)
  except Exception as e:
   if attempt==2:return dict(path=path,ok=False,error=str(e))
   time.sleep(1)
paths=M['pages']+['/_leadership-assets/header.css','/_leadership-assets/header.js','/_leadership-assets/robot.png']+[v['src'] for v in json.loads((P/'portrait-assets.json').read_text()).values() if v.get('src')]+['/ceo/sitemap.xml','/_leadership-assets/style.css','/_leadership-assets/search.js','/','/market-recap/2026-12-04/','/sitemaps/predictions-2035.xml']
results=[]
with concurrent.futures.ThreadPoolExecutor(8) as pool:
 for i,r in enumerate(pool.map(check,paths)):
  results.append(r)
  if (i+1)%100==0:print('Checked',i+1,flush=True)
(P/'production/live-verification.json').write_text(json.dumps(results,indent=2))
print('Live verified',len(results),'failures',[x for x in results if not x['ok']],flush=True)
