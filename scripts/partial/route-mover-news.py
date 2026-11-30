"""Route only the mover-news page and its dedicated assets to its published overlay."""
import json,os,urllib.request
base='https://api.cloudflare.com/client/v4'
def api(path,data=None):
 r=urllib.request.Request(base+path,data=None if data is None else json.dumps(data).encode(),headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':'application/json'})
 d=json.load(urllib.request.urlopen(r,timeout=60));assert d['success'];return d['result']
zones=api('/zones?name=stockstobuynow.ai');assert len(zones)==1
prefix='/zones/'+zones[0]['id']+'/workers/routes'
routes=api(prefix)
for pattern in ['www.stockstobuynow.ai/news', 'www.stockstobuynow.ai/news/*', 'www.stockstobuynow.ai/_mover-news-assets/*']:
 matches=[r for r in routes if r['pattern']==pattern]
 assert len(matches)<=1
 if matches and matches[0].get('script')=='stockstobuynow-mover-news':continue
 payload={'pattern':pattern,'script':'stockstobuynow-mover-news'}
 if matches:
  req=urllib.request.Request(base+prefix+'/'+matches[0]['id'],data=json.dumps(payload).encode(),method='PUT',headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':'application/json'})
  d=json.load(urllib.request.urlopen(req,timeout=60));assert d['success']
 else:api(prefix,payload)
 print('Routed',pattern,'to mover-news overlay')
