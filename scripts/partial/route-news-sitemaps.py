"""Assign only the three refreshed sitemap endpoints to the news asset service."""
import json, os, pathlib, urllib.request
BASE='https://api.cloudflare.com/client/v4'
def api(path, data=None, method=None):
 request=urllib.request.Request(BASE+path,data=None if data is None else json.dumps(data).encode(),method=method,headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':'application/json'})
 with urllib.request.urlopen(request,timeout=60) as response: result=json.load(response)
 assert result['success'], 'Cloudflare route operation failed'
 return result['result']
zones=api('/zones?name=stockstobuynow.ai');assert len(zones)==1
prefix='/zones/'+zones[0]['id']+'/workers/routes'
routes=api(prefix)
patterns=['www.stockstobuynow.ai/sitemap.xml*','www.stockstobuynow.ai/sitemaps/en-1.xml*','www.stockstobuynow.ai/news-sitemap.xml*']
pathlib.Path('news-sitemap-routes-before.json').write_text(json.dumps([r for r in routes if r['pattern'] in patterns],indent=2))
for pattern in patterns:
 matches=[r for r in routes if r['pattern']==pattern];assert len(matches)<=1
 if matches:
  assert matches[0].get('script') in ['stockstobuynow-legal','stockstobuynow-research','stockstobuynow-mover-news'], 'Unexpected sitemap route owner; review before replacing'
  if matches[0]['script']=='stockstobuynow-mover-news':continue
 payload={'pattern':pattern,'script':'stockstobuynow-mover-news'}
 if matches:api(prefix+'/'+matches[0]['id'],payload,'PUT')
 else:api(prefix,payload,'POST')
 print('Routed',pattern,'to refreshed news sitemaps')
after=api(prefix)
for pattern in patterns:assert any(r['pattern']==pattern and r.get('script')=='stockstobuynow-mover-news' for r in after)
untouched={r['id']:r for r in routes if r['pattern'] not in patterns}
assert all(any(r==old for r in after) for old in untouched.values()), 'Unrelated routes changed during update; inspect concurrent deployment'
