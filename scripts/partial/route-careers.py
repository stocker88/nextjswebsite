"""Route only the careers page and its dedicated assets to its published overlay."""
import json,os,urllib.request
base='https://api.cloudflare.com/client/v4'
def api(path,data=None):
 r=urllib.request.Request(base+path,data=None if data is None else json.dumps(data).encode(),headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':'application/json'})
 d=json.load(urllib.request.urlopen(r,timeout=60));assert d['success'];return d['result']
zones=api('/zones?name=stockstobuynow.ai');assert len(zones)==1
prefix='/zones/'+zones[0]['id']+'/workers/routes'
routes=api(prefix)
for pattern in ['www.stockstobuynow.ai/company','www.stockstobuynow.ai/company/','www.stockstobuynow.ai/company/culture','www.stockstobuynow.ai/company/culture/','www.stockstobuynow.ai/company/careers*','www.stockstobuynow.ai/_careers-assets/*']:
 matches=[r for r in routes if r['pattern']==pattern]
 assert len(matches)<=1
 if matches and matches[0].get('script')=='stockstobuynow-careers':continue
 payload={'pattern':pattern,'script':'stockstobuynow-careers'}
 if matches:
  req=urllib.request.Request(base+prefix+'/'+matches[0]['id'],data=json.dumps(payload).encode(),method='PUT',headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':'application/json'})
  d=json.load(urllib.request.urlopen(req,timeout=60));assert d['success']
 else:api(prefix,payload)
 print('Routed',pattern,'to careers overlay')
