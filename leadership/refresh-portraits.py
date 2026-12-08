"""Cache approved portrait images locally; keep source and licence alongside each asset."""
import json,re,urllib.request,urllib.parse,concurrent.futures,hashlib,io
from pathlib import Path
from PIL import Image,ImageOps
P=Path(__file__).parent; A=P/'production/public/_leadership-assets/portraits';A.mkdir(parents=True,exist_ok=True)
D=json.loads((P/'people.json').read_text()); L=json.loads((P/'portrait-licenses.json').read_text()); M={d['name']:d for d in json.loads((P/'profiles.json').read_text())}
items={}
for d in D:
 w=d['wiki'];name=d['name'];m=M.get(name);lic=L.get(w.get('pageimage',''))
 if m:items[name]=dict(url=m['image'],artist=m['credit'],license=m['license'],licenseUrl=m['licenseUrl'],source=m['imageSource'])
 elif lic and lic.get('allowed') and w.get('thumbnail'):items[name]=dict(url=w['thumbnail']['source'],artist=lic['artist'],license=lic['license'],licenseUrl=lic['licenseUrl'],source=lic['url'])
items['William M. Brown']=dict(url='https://d1io3yog0oux5.cloudfront.net/_d2777b2193a93d6c5a932bea12c66a53/3m/db/3210/30866/photo_resized_square.jpg',artist='3M',license='Official leadership portrait',licenseUrl='https://investors.3m.com/governance/corporate-officers',source='https://investors.3m.com/governance/corporate-officers')
old=json.loads((P/'portrait-assets.json').read_text()) if (P/'portrait-assets.json').exists() else {}
def one(pair):
 name,m=pair;key=hashlib.sha256(m['url'].encode()).hexdigest()[:16];dest=A/(key+'.webp')
 try:
  if not dest.exists():
   url=m['url'].split('?')[0]
   req=urllib.request.Request(url,headers={'User-Agent':'StocksToBuyNowResearch/1.0 (https://www.stockstobuynow.ai/editorial-policy/)'})
   data=urllib.request.urlopen(req,timeout=20).read();img=ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert('RGB');img.thumbnail((600,800));img.save(dest,'WEBP',quality=83)
  with Image.open(dest) as img:w,h=img.size
  return name,dict(**m,src='/_leadership-assets/portraits/'+dest.name,width=w,height=h)
 except Exception as e:return name,dict(error=str(e),**m)
with concurrent.futures.ThreadPoolExecutor(4) as pool:
 for i,(n,m) in enumerate(pool.map(one,items.items())):
  old[n]=m
  if i%25==0:print('Portraits',i,flush=True)
(P/'portrait-assets.json').write_text(json.dumps(old,indent=2));print('Cached',sum('src' in x for x in old.values()),'failed',[(n,m['error']) for n,m in old.items() if 'error'in m],flush=True)
