import json,re
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urlparse
from xml.etree import ElementTree as ET
P=Path(__file__).parent;out=P/'production/public';m=json.loads((P/'production/manifest.json').read_text());errors=[]
for f in out.rglob('*.html'):
 s=BeautifulSoup(f.read_text(),'html.parser');p='/'+str(f.parent.relative_to(out))+'/'
 if not s.title or not s.h1:errors.append((p,'missing title/h1'))
 for el in s.select('script[type="application/ld+json"]'):
  try:json.loads(el.string)
  except:errors.append((p,'invalid schema'))
 for im in s.select('img[src^="/_leadership-assets/"]'):
  if not (out/im['src'].lstrip('/')).exists():errors.append((p,'missing portrait '+im['src']))
 for a in s.select('[href]'):
  u=a['href'].split('#')[0].split('?')[0]
  if u.startswith(('/ceo/','/richest-people/','/_leadership-assets/')):
   target=out/u.strip('/')
   if u.endswith('/'):target=target/'index.html'
   if not target.exists():errors.append((p,'broken link '+u))
 if '—' in s.get_text():errors.append((p,'em dash'))
 if not re.search(r'/\d{4}-\d{2}-\d{2}/',p) and s.select_one('meta[name="robots"]')['content'].startswith('noindex'):errors.append((p,'unexpected noindex'))
root=ET.parse(out/'ceo/sitemap.xml');locs=[e.text for e in root.findall('.//{*}loc')]
assert len(locs)==len(set(locs))
assert len(locs)==len(m['pages']),(len(locs),len(m['pages']))
assert m['companies']==500 and m['ranking']==100
s=BeautifulSoup((out/'ceo/index.html').read_text(),'html.parser');assert len(s.select('.company-row'))==500
s=BeautifulSoup((out/'richest-people/index.html').read_text(),'html.parser');assert len(s.select('.rank-row'))==110
assert not errors,errors[:20]
print(json.dumps(dict(companies=500,ranking=100,people=m['people'],indexable=len(locs),htmlFiles=len(list(out.rglob('*.html'))),biographies=m['biographies'],result='PASS')))
