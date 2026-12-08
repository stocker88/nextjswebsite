import json,re,html
from pathlib import Path
P=Path(__file__).parent
s=(P/'evidence/rich-2026-12-08.html').read_text()
def clean(s):return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]*>',' ',s))).strip()
rich=[]
for tr in re.findall(r'<tr\b[^>]*>(.*?)</tr>',s,re.S):
 td=re.findall(r'<td\b[^>]*>(.*?)</td>',tr,re.S)
 if len(td)<3:continue
 spans=re.findall(r'<span class="block[^>]*>(.*?)</span>',td[1],re.S)
 if len(spans)<2:continue
 rich.append(dict(rank=int(clean(td[0])),name=clean(spans[0]),wealthSource=clean(spans[1]),worth=clean(td[2]),country=clean(td[5]) if len(td)>5 else '',sourceUrl='https://billionairetracker.us/billionaires',profileSource='https://billionairetracker.us'+re.search('href="([^"]+)"',td[1])[1],asOf='2026-12-08'))
assert len(rich)==100
D=json.loads((P/'people.json').read_text());existing={d['rich']['name']:d for d in D if d.get('rich')}
if 'David Sun' not in existing:
 w={'missing':True,'name':'David Sun'}
 entry=dict(name='David Sun',companies=[],rich=None,wiki=w);D.append(entry);existing['David Sun']=entry
for d in D:
 if d.get('rich'):d['rich'].setdefault('asOf','2026-12-07')
assert set(x['name'] for x in rich)<=set(existing)
for r in rich:existing[r['name']]['rich']=r
(P/'ranking.json').write_text(json.dumps(rich,indent=2));(P/'people.json').write_text(json.dumps(D,indent=2))
ov=json.loads((P/'editorial-overrides.json').read_text())
ov['David Sun']={'source':'https://en.wikipedia.org/wiki/David_Sun_(businessman)','birthDate':'1951-10-12','biography':['David Sun co-founded Kingston Technology with John Tu in 1987. The business makes computer memory and storage products, linking his wealth to ownership of a privately held technology company.','Born in Taiwan, Sun moved to the United States in 1977. He and Tu had previously built and sold Camintonn, another memory business. At Kingston, they sold a majority stake to SoftBank in 1996 and bought it back in 1999.']}
ov['William M. Brown']={**ov.get('William M. Brown',{}),'role':'Chairman and CEO','reportedAge':'63','ageDate':'March 24, 2026','ageSource':'https://investors.3m.com/financials/sec-filings/content/0000066740-26-000151/mmm-20260324.htm','source':'https://investors.3m.com/governance/corporate-officers','biography':['William “Bill” Brown leads 3M as chairman and chief executive. His earlier career included leading Harris Corporation and L3Harris Technologies, giving him experience running large industrial and technology businesses.','Before Harris, Brown spent 14 years at United Technologies and seven years at McKinsey. He studied mechanical engineering at Villanova University and earned an MBA from Wharton. His career combines engineering, consulting and operational leadership.']}
(P/'editorial-overrides.json').write_text(json.dumps(ov,indent=2));print('Refreshed 100 ranking values; added sourced Brown age and biography')
