"""Publishable leadership pages. Source copies retained in evidence; no fabricated wealth."""
import json,re,html,unicodedata,hashlib,shutil
from pathlib import Path
from datetime import date
P=Path(__file__).resolve().parent; OUT=P/'production'/'public'; OUT.mkdir(parents=True,exist_ok=True)
import os
from site_header import render_header
DATE=os.environ.get('EDITION_DATE','2026-12-08'); _day=date.fromisoformat(DATE); LABEL=_day.strftime('%B ')+str(_day.day)+_day.strftime(', %Y'); MONTH=_day.strftime('%B %Y'); HOST='https://www.stockstobuynow.ai'; E=html.escape
D=json.loads((P/'people.json').read_text()); R=json.loads((P/'ranking.json').read_text()); MAG=json.loads((P/'profiles.json').read_text()); MAG={x['name']:x for x in MAG}
LICENSES=json.loads((P/'portrait-licenses.json').read_text()) if (P/'portrait-licenses.json').exists() else {}
PORTRAITS=json.loads((P/'portrait-assets.json').read_text())
OVERRIDES=json.loads((P/'editorial-overrides.json').read_text()) if (P/'editorial-overrides.json').exists() else {}
def slug(n):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',n).encode('ascii','ignore').decode().lower()).strip('-')
# Canonical identity deduplication, while preserving all share-class and co-CEO relationships.
merged={}
for d in D:
 w=d['wiki']; key=w.get('pageid') if w.get('extract') else d['name']
 if key in merged:
  merged[key]['companies']+=d['companies']
  if d.get('rich'):merged[key]['rich']=d['rich']
 else:merged[key]=d
D=list(merged.values())
for d in D:
 d['display']=d['wiki'].get('title',d['name']) if d['wiki'].get('extract') else d['name']
 d['display']=re.sub(r' \([^)]*\)$','',d['display'])
 d['slug']=slug(d['display']);d['url']='/ceo/'+d['slug']+'/'
 d['companies']=list({x['ticker']:x for x in d['companies']}.values())
 if d['display'] in MAG:d['mag']=MAG[d['display']]
 d['manual']=OVERRIDES.get(d['name'],{})
assert len({d['slug'] for d in D})==len(D),'Duplicate person slug'
byrich={d['rich']['name']:d for d in D if d.get('rich')}
css=(P/'public/style.css').read_text()+'''
.topnav{display:flex;gap:18px;flex-wrap:wrap;font-size:14px}.bar{align-items:center}.wide{max-width:1120px}.rank-wrap{overflow-x:auto;border:1px solid #30364e;border-radius:14px;margin:22px 0}table{border-collapse:collapse;width:100%;font-size:15px}th,td{text-align:left;padding:14px 16px;border-bottom:1px solid #30364e}th{background:#182039;color:#c6b5ff;white-space:nowrap}td a{font-weight:650}tbody tr:hover{background:#182039}.rank{color:#ad99e9}.worth{white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:700}.search{width:100%;padding:15px;border:1px solid #5c5278;border-radius:10px;background:#151c30;color:white;font-size:16px;margin:12px 0}.metrics{display:flex;gap:22px;flex-wrap:wrap;margin:25px 0}.metric{padding:18px;border:1px solid #30364e;border-radius:12px;min-width:180px}.metric strong{font-size:26px;display:block}.bio p{margin-bottom:22px}.initials{display:grid;place-items:center;width:100%;height:230px;border-radius:18px;background:linear-gradient(135deg,#30264d,#183448);font-size:62px;color:#d0bfff}.source-note{font-size:12px;border-top:1px solid #30364e;padding-top:14px}.archive-banner{background:#26203c;padding:14px;border-radius:10px;margin-bottom:24px}.pill{display:inline-block;padding:6px 12px;background:#242b43;border-radius:20px;margin:4px;font-size:13px}.updated{font-size:14px;color:#b7a5e1}.bio h3{margin-top:30px}.chart{display:flex;gap:10px;align-items:flex-end;height:140px;margin:20px 0}.bar-column{background:#af94ed;min-width:35px;border-radius:4px 4px 0 0}.photo .initials{height:290px}.footnav{display:flex;gap:20px;flex-wrap:wrap;margin-bottom:20px}.index-intro{max-width:780px}.quiet{color:#acb7cb}.mobile-only{display:none}@media(max-width:700px){th,td{padding:12px 10px;font-size:13px}.company-cell{min-width:180px}.bar{display:block}.topnav{margin-top:14px}.photo .initials{height:140px;font-size:32px}.hide-mobile{display:none}.metrics{gap:10px}.metric{min-width:135px;padding:12px}.hero{gap:15px}h1{overflow-wrap:anywhere}}
'''
css+='\n.person-cell{display:flex;align-items:center;gap:13px;min-width:250px}.person-cell+.person-cell{margin-top:12px}.person-photo{display:flex;width:64px;height:72px;flex:none;border-radius:10px;overflow:hidden;background:#232b43}.person-photo img{width:100%;height:100%;object-fit:cover;object-position:50% 25%}.initials-small{align-items:center;justify-content:center;color:#c6b5ff;font-size:20px}.person-facts{display:block;margin-top:4px;font-size:12px;line-height:1.5;color:#b8c4d9}.unknown{font-size:19px}.person-cell>a{flex:none}.photo{display:block!important}@media(max-width:700px){.company-cell{min-width:110px}.person-cell{min-width:190px;gap:9px}.person-photo{width:48px;height:58px}.person-facts{font-size:11px}.company-row td{vertical-align:top}.rank-row .person-cell{min-width:165px}}@media(max-width:360px){.hero .photo{max-width:160px}}\n'
(OUT/'_leadership-assets').mkdir(exist_ok=True);(OUT/'_leadership-assets/style.css').write_text(css)
(OUT/'_leadership-assets/search.js').write_text("document.querySelectorAll('[data-filter]').forEach(i=>i.addEventListener('input',()=>{const q=i.value.toLowerCase().trim();document.querySelectorAll(i.dataset.filter).forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q))}));")
shutil.copyfile(P/'header.js',OUT/'_leadership-assets/header.js')
paths=[]
def page(path,title,desc,body,schema=None,canonical=None,noindex=False):
 dest=OUT/path.strip('/')/'index.html';dest.parent.mkdir(parents=True,exist_ok=True)
 canonical=canonical or path
 structured={'@context':'https://schema.org','@type':'WebPage','name':title,'url':HOST+canonical,'dateModified':DATE,'publisher':{'@type':'Organization','name':'Stocks to Buy Now Research','url':HOST}}
 if schema:structured.update(schema)
 s='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(title)+'</title><meta name="description" content="'+E(desc)+'"><meta name="robots" content="'+('noindex,follow' if noindex else 'index,follow,max-image-preview:large')+'"><link rel="canonical" href="'+E(HOST+canonical)+'"><meta property="og:title" content="'+E(title)+'"><meta property="og:description" content="'+E(desc)+'"><meta property="og:url" content="'+E(HOST+canonical)+'"><meta property="og:type" content="article"><link rel="stylesheet" href="/_leadership-assets/style.css?v=4"><script type="application/ld+json">'+json.dumps(structured,ensure_ascii=False).replace('<','\\u003c')+'</script><link rel="stylesheet" href="/_leadership-assets/header.css?v=4"><script defer src="/_leadership-assets/search.js"></script><script defer src="/_leadership-assets/header.js?v=4"></script></head><body>'+render_header(path)+'<main>'+body+'<footer class="footer"><nav class="footnav"><a href="/ceo/">S&P 500 CEOs</a><a href="/richest-people/">Top 100 richest people</a><a href="/richest-people/archive/">Past rankings</a><a href="/ceo/sitemap.xml">Sitemap</a><a href="/editorial-policy/">Editorial policy</a></nav>Stocks to Buy Now Research · '+LABEL+'<p>Educational information. Estimates can change. No affiliation or endorsement by the people or companies profiled.</p></footer></main></body></html>'
 dest.write_text(s)
 if not noindex:paths.append(path)
 return s

def link(u,t):return '<a href="'+E(u)+'">'+E(t)+'</a>'
def date_label(value):
 day=date.fromisoformat(value);return day.strftime('%B ')+str(day.day)+day.strftime(', %Y')
def wealth(d):
 r=d.get('rich');m=d.get('mag')
 if r:return r['worth'],date_label(r.get('asOf',DATE))
 if m:return m['worth'],m['worthdate']
 return '', ''
def portrait_data(d):return PORTRAITS.get(d['name'],{})
def portrait(d,compact=False):
 m=portrait_data(d)
 if m.get('src'):
  img='<img src="'+E(m['src'])+'" alt="'+E(d['display'])+'" width="'+str(m['width'])+'" height="'+str(m['height'])+'" loading="lazy" decoding="async">'
  if compact:return '<span class="person-photo">'+img+'</span>'
  return '<figure class="photo">'+img+'<figcaption>'+E(m['artist'])+' · '+link(m['licenseUrl'],m['license'])+' · '+link(m['source'],'Original')+'. Resized; display crop.</figcaption></figure>'
 initials=E(''.join(x[0] for x in d['display'].split()[:2]))
 return '<span class="person-photo initials-small" aria-label="'+E(d['display'])+'">'+initials+'</span>' if compact else '<figure class="photo"><div class="initials" aria-label="'+E(d['display'])+'">'+initials+'</div></figure>'
def person_cell(d):
 a=age(d);worth,when=wealth(d);manual=d['manual']
 agecopy='Age '+a if a else 'Age not available'
 if manual.get('reportedAge'):agecopy+=' (reported '+manual['ageDate']+')'
 detail=agecopy+' · '+('Approx. '+worth if worth else 'Net worth not available')
 return '<div class="person-cell">'+link_portrait(d)+'<div>'+link(d['url'],d['display'])+'<span class="person-facts">'+E(detail)+'</span>'+('<span class="note">Estimate: '+E(when)+'</span>' if worth else '')+'</div></div>'
def link_portrait(d):return '<a href="'+d['url']+'" tabindex="-1" aria-hidden="true">'+portrait(d,True)+'</a>'
def rank_table(rows):
 return '<div class="rank-wrap"><table><thead><tr><th>Rank</th><th>Name, age & profile</th><th>Approx. net worth</th><th class="hide-mobile">Main source of wealth</th></tr></thead><tbody>'+''.join('<tr class="rank-row"><td class="rank">'+str(r['rank'])+'</td><td>'+person_cell(byrich[r['name']])+'</td><td class="worth">'+E(r['worth'])+'</td><td class="hide-mobile">'+E(r['wealthSource'])+'</td></tr>' for r in rows)+'</tbody></table></div>'

def biography(d):
 if d.get('mag'):
  return ''.join('<h3>'+E(h)+'</h3><p>'+E(t)+'</p>' for h,t in d['mag']['story']),None
 if d['manual'].get('biography'):return ''.join('<p>'+E(x)+'</p>' for x in d['manual']['biography']),None
 w=d['wiki'];raw=w.get('extract','');blocks=re.split(r'\n(={2,5} [^\n]+ ={2,5})\n',raw)
 selected=[]
 if raw:
  intro=blocks[0].strip().split('\n');selected.append(('Career overview','\n'.join(intro[:2])))
  for i in range(1,len(blocks)-1,2):
   heading=blocks[i].strip('= ').strip()
   if re.search(r'early life|education|career|business career|professional|background',heading,re.I) and not re.search('political|controvers|litigation',heading,re.I):selected.append((heading,blocks[i+1]))
  # Preserve complete sentences, maximum 650 licensed biography words per profile.
  count=0;out=[]
  for heading,section in selected:
   paras=[];section_words=0
   for para in section.strip().split('\n'):
    para=re.sub(r'\[\d+\]|\[citation needed\]','',para).strip().replace('—',', ')
    if not para or para.startswith('='):continue
    if count>=650 or section_words>=220:break
    sentences=re.split(r'(?<=[.!?])\s+',para);keep=[]
    for sent in sentences:
     if re.search(r'net worth|world.s (wealthiest|richest)|global elite',sent,re.I):continue
     if re.search(r'alcohol|sexual|affair|abuse|allegation',sent,re.I):continue
     if section_words+len(sent.split())>240:break
     if count+len(sent.split())>680:break
     keep.append(sent);count+=len(sent.split());section_words+=len(sent.split())
    if keep:paras.append('<p>'+E(' '.join(keep))+'</p>')
   if paras:out.append('<h3>'+E(heading)+'</h3>'+''.join(paras))
  if out:
   src=w.get('fullurl','https://en.wikipedia.org/wiki/'+w['title'].replace(' ','_'))
   revision='https://en.wikipedia.org/w/index.php?oldid='+str(w.get('lastrevid',''))
   note='<p class="source-note">Biography excerpts adapted from '+link(src,w['title'])+' by Wikipedia contributors, '+link(revision,'source revision')+', under '+link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')+'. Sections selected, shortened and reformatted. This licence applies to the adapted biography text.</p>'
   return ''.join(out)+note,src
 return '',None

def age(d):
 manual=d['manual']
 if manual.get('reportedAge'):return manual['reportedAge']
 if manual.get('birthDate'):
  born=date.fromisoformat(manual['birthDate']);return str(_day.year-born.year-((_day.month,_day.day)<(born.month,born.day)))
 raw=d['wiki'].get('extract','')[:1200]
 match=re.search(r'\bborn\s+(\d{1,2}\s+[A-Z][a-z]+\s+\d{4}|[A-Z][a-z]+\s+\d{1,2},?\s+\d{4})',raw)
 if match:
  from datetime import datetime
  for fmt in ['%d %B %Y','%B %d, %Y','%B %d %Y']:
   try:
    born=datetime.strptime(match[1],fmt).date();now=date.fromisoformat(DATE);return str(now.year-born.year-((now.month,now.day)<(born.month,born.day)))
   except ValueError:pass
 year=re.search(r'\bborn\s+(?:c\.?\s*)?(19\d{2})\b',raw) or re.search(r'Born (19\d{2})',d.get('mag',{}).get('age',''))
 if year:
  delta=_day.year-int(year[1]);return str(delta-1)+'–'+str(delta)
 return d.get('mag',{}).get('age','')

for d in D:
 n=d['display'];companies=d['companies'];r=d.get('rich');a=age(d);m=d.get('mag'); manual=d['manual'];sources=[]
 c=companies[0] if companies else None
 role=((manual.get('role','CEO')+' of '+c['company'])) if c else 'Business & wealth profile'
 if c and ' & ' in c.get('ceo',''):role='Co-CEO of '+c['company']
 worth=r['worth'] if r else m['worth'] if m else ''
 intro=n+' is '+(('the '+role+'.') if c else 'profiled in this edition of the world’s 100 richest people.')
 if a:intro+=(' His reported age was '+a+' on '+manual['ageDate']+'.') if manual.get('reportedAge') else (' Aged '+a+' as of '+LABEL+'.')
 if r:intro+=' The wealth ranking dated '+date_label(r.get('asOf',DATE))+' places '+r['name']+' at number '+str(r['rank'])+', with an estimated fortune of '+worth+'.'
 elif m:intro+=' The latest cited estimate puts his net worth at approximately '+worth+'.'
 if c:sources+=[(c.get('roleSource',c.get('trackerUrl','')), 'Leadership record: '+c['company'])]
 bio,wikiurl=biography(d)
 if wikiurl:sources.append((wikiurl,'Biographical background and references'))
 if manual.get('ageSource'):sources.append((manual['ageSource'],'Reported age in company proxy statement'))
 if manual.get('source'):sources.append((manual['source'],'Company biography and leadership announcement'))
 if m:sources += [(u,t) for t,u in m['sources']]
 stats='<div class="stats">'+('<div class="stat"><span class="label">Estimated net worth</span><span class="value">'+E(worth)+'</span><span class="note">'+E(wealth(d)[1])+'</span></div>' if worth else '<div class="stat"><span class="label">Approximate net worth</span><span class="value unknown">Not available</span></div>')+('<div class="stat"><span class="label">Age</span><span class="value">'+a+'</span><span class="note">'+E(('Reported '+manual['ageDate']) if manual.get('reportedAge') else LABEL)+'</span></div>' if a else '<div class="stat"><span class="label">Age</span><span class="value unknown">Not available</span></div>')+'<div class="stat"><span class="label">'+('Company' if c else 'Wealth source')+'</span><span class="value" style="font-size:22px">'+E(c['ticker'] if c else r['wealthSource'])+'</span></div></div>'
 content='<section id="background" class="bio"><h2>Background and career</h2>'+bio+'</section>' if bio else ''
 if companies:
  content+='<section id="company"><h2>Company and leadership record</h2>'
  for co in {x['cik']:x for x in companies}.values():
   content+='<h3>'+E(co['company'])+'</h3><p>'+E(n+' leads '+co['company']+', an S&P 500 company in '+co['industry']+'. The company is headquartered in '+co['headquarters']+'.')+'</p>'
   ep=P/'evidence'/('company-'+co['ticker']+'.json')
   if ep.exists():
    ev=json.loads(ep.read_text());filings=ev.get('filings',[])
    if filings:
     content+='<p>'+link(filings[0],'Read the SEC filing cited in the leadership record')+'</p>';sources.append((filings[0],'SEC leadership filing: '+co['company']))
   content+='<p>'+link(co['companyWiki'],'Company history and business background')+' · '+link('https://www.sec.gov/edgar/browse/?CIK='+co['cik']+'&owner=exclude','Company SEC filings')+'</p>'
  # Add licensed company-specific context when the leader lacks a standalone biography.
  if not bio:
   co=companies[0]; cp=P/'evidence'/('company-wiki-'+co['ticker']+'.json')
   cw=json.loads(cp.read_text()) if cp.exists() else {}
   extract=cw.get('extract','').split('\n\n==')[0]
   paragraphs=[];words=0
   for para in extract.split('\n'):
    para=para.strip().replace('—',', ')
    if not para:continue
    if words+len(para.split())>300:break
    paragraphs.append('<p>'+E(para)+'</p>');words+=len(para.split())
   if paragraphs:
    content+='<h3>The business '+E(n)+' leads</h3>'+''.join(paragraphs)+'<p class="source-note">Company background excerpted from '+link(cw.get('fullurl',co['companyWiki']),cw.get('title',co['company']))+' by Wikipedia contributors, '+link('https://en.wikipedia.org/w/index.php?oldid='+str(cw.get('lastrevid','')),'source revision')+', under '+link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')+'. Selected and reformatted.</p>'
  content+='</section>'
 if r:
  sources.append((r['sourceUrl'],'Dated wealth ranking, Forbes estimates reported by Billionaire Tracker'))
  content+='<section id="wealth"><h2>Net worth and source of wealth</h2><p>'+E('The '+date_label(r.get('asOf',DATE))+' ranking estimates '+r['name']+' at '+worth+'. Its principal attributed source of wealth is '+r['wealthSource']+'.')+'</p><p>'+('The published entry includes family wealth, so this is not a separate estimate of the named person’s individually owned assets.' if '& family' in r['name'] else 'Net worth estimates reflect assets less estimated liabilities. Ownership values can change with share prices, transactions and the assumptions used to value private companies.')+'</p><p class="note">Source: Forbes real-time estimates as reported by '+link(r['sourceUrl'],'Billionaire Tracker')+'. This estimate was retrieved on '+date_label(r.get('asOf',DATE))+'.</p></section>'
 elif m:content+='<section id="wealth"><h2>How wealth developed</h2><p>'+E(m['wealth'])+'</p></section>'
 if m and m.get('history'):
  content+='<section id="wealth-history"><h2>Net worth over time</h2><p class="note">Selected dated estimates, not investment returns.</p>'
  history=[list(x) for x in m['history']]
  if r:
   val=float(re.sub('[^0-9.]','',worth));val=val/1000 if 'M' in worth else val
   history=[x for x in history if x[0]!=LABEL]+[[LABEL,val,worth,r['sourceUrl']]]
  maximum=max(x[1] for x in history)
  for dat,val,shown,u in history:content+='<div class="wealth-row"><div class="wealth-label"><span>'+E(dat)+'</span><strong>'+E(shown)+'</strong></div><div class="wealth-track"><div style="width:'+str(val/maximum*100)+'%"></div></div>'+link(u,'Source')+'</div>'
  content+='</section>'
 if m:content+='<section><h2>Leadership skills and investor perspective</h2><div class="tags">'+''.join('<span>'+E(t)+'</span>' for t in m['skills'])+'</div><p class="analysis" style="margin-top:18px">'+E(m['analysis'])+'</p></section>'
 if m:content+='<section><h2>Family and further viewing</h2><p>'+E(m['family'])+'</p><p>'+link(m['video'][1],m['video'][0])+'</p></section>'
 if not bio and not manual.get('biography'):
  content+='<section><h2>Explore the career record</h2><p>The linked leadership record and company filings provide the starting point for researching appointments, responsibilities and executive compensation. Personal net worth is not the same as reported pay or the value of disclosed company shares.</p></section>'
 sources=list(dict.fromkeys((u,t) for u,t in sources if u))
 content+='<section id="sources"><h2>Sources and further reading</h2><ul class="sources">'+''.join('<li>'+link(u,t)+'</li>' for u,t in sources)+'</ul></section>'
 aside='<aside><div class="card"><span class="eyebrow">Understand ownership</span><h2>Research the businesses behind the wealth.</h2><p>Explore companies, earnings and valuation before deciding what belongs in your portfolio.</p><a class="button" href="/">Explore stocks to buy now →</a><p class="small">A founder’s fortune does not predict your returns. Diversification and the price you pay matter.</p></div><div class="card"><h3>Keep learning</h3><p>'+link('/learn/','Stocks and options education →')+'</p></div><p>'+link('/richest-people/','See the top 100 richest people →')+'</p><p>'+link('/ceo/','Browse all S&P 500 CEOs →')+'</p><p>'+link(d['url']+DATE+'/','View this dated edition')+'</p></aside>'
 body='<div class="crumb">'+link('/ceo/','Leadership & wealth')+' / '+E(n)+'</div><div class="hero"><div><span class="eyebrow">'+E(role)+'</span><h1>'+E(n)+'</h1><p class="lead">'+E(intro)+'</p><p class="updated">Published '+LABEL+'</p></div>'+portrait(d)+'</div>'+stats+'<nav class="tabs">'+('<a href="#background">Biography</a>' if bio else '')+('<a href="#wealth">Net worth</a>' if worth else '')+'<a href="#sources">Sources</a><a href="/richest-people/">World ranking</a></nav><div class="columns"><article>'+content+'</article>'+aside+'</div>'
 title=n+': '+(c['company']+' '+manual.get('role','CEO')+', ' if c else '')+('Net Worth, ' if worth else '')+('Age & ' if a else '')+'Biography ('+str(_day.year)+')'
 desc=(n+' '+role+'. '+(worth+' estimated net worth. ' if worth else '')+'Explore career history, background, education and dated sources. Updated '+LABEL+'.')[:170]
 entity={'@type':'Person','name':n,'url':HOST+d['url']}
 if c:entity.update(jobTitle=manual.get('role', 'Co-Chief Executive Officer' if ' & ' in c.get('ceo','') else 'Chief Executive Officer'),worksFor={'@type':'Organization','name':c['company']})
 if wikiurl:entity['sameAs']=[wikiurl]
 if portrait_data(d).get('src'):entity['image']=HOST+portrait_data(d)['src']
 page(d['url'],title,desc,body,{'@type':'ProfilePage','mainEntity':entity,'dateCreated':DATE})
 # Dated copies remain accessible; canonical consolidates identical profile editions.
 if os.environ.get('REFRESH_CURRENT_EDITION')=='1' or not (OUT/(d['url']+DATE+'/').strip('/')/'index.html').exists():page(d['url']+DATE+'/',title,desc,'<p class="archive-banner">Edition published '+LABEL+'. '+link(d['url'],'Latest profile')+'</p>'+body,{'@type':'ProfilePage','mainEntity':entity,'dateCreated':DATE},canonical=d['url'],noindex=True)

ranking_intro='<span class="eyebrow">Global wealth ranking</span><h1>Top 100 richest people<br>in the world</h1><p class="lead">'+MONTH+': the people, businesses and ownership stakes behind the world’s largest estimated fortunes.</p><p class="updated">Edition: '+LABEL+'</p><div class="index-intro"><p>'+E(R[0]['name']+' heads this edition at '+R[0]['worth']+', followed by '+R[1]['name']+' at '+R[1]['worth']+'. The ranking links to biographies covering how each person’s business career developed.')+'</p><p>These are estimates, not cash balances. Public shares, privately held businesses, inherited ownership and other assets can all contribute. Entries labelled “& family” include wealth attributed to a family in the source.</p></div>'
rankingbody=ranking_intro+'<input class="search" aria-label="Search the richest people" placeholder="Search a name or source of wealth" data-filter=".rank-row">'+rank_table(R)+'<section><h2>How to read this ranking</h2><p>Values come from Forbes real-time estimates reported by Billionaire Tracker, retrieved on '+LABEL+'. The list preserves that single retrieval rather than combining values checked at different times. Prices and private-company estimates change, so other publishers or later checks may show different totals and ordering.</p><p>'+link('https://billionairetracker.us/billionaires','Ranking source')+' · '+link('https://www.forbes.com/real-time-billionaires/','Forbes methodology and live ranking')+' · '+link('/richest-people/'+DATE+'/','Permanent link to this edition')+'</p><p>The top 10 below are part of the same 100-person edition. Wealth ranking is not a recommendation to buy a company’s shares.</p></section><section id="top-10"><h2>Top 10 richest people in the world</h2>'+rank_table(R[:10])+'</section><div class="card"><h2>Explore the companies behind the names</h2><p>Read the leadership profiles and compare businesses before making an investment decision.</p>'+link('/ceo/','Browse S&P 500 CEO profiles →')+'</div>'
items=[{'@type':'ListItem','position':i+1,'url':HOST+byrich[r['name']]['url'],'name':r['name']} for i,r in enumerate(R)]
schema={'@type':'CollectionPage','mainEntity':{'@type':'ItemList','numberOfItems':100,'itemListElement':items}}
page('/richest-people/','Top 100 Richest People in the World ('+MONTH+')','Explore the world’s 100 richest people, their dated net worth estimates, companies and biographies. '+LABEL+' ranking.',rankingbody,schema)
page('/richest-people/'+DATE+'/','100 Richest People in the World: '+LABEL,'The '+LABEL+' wealth ranking, with 100 profiles and dated net worth estimates.',rankingbody,schema)
page('/richest-people/archive/','Richest People Rankings by Date | Stocks to Buy Now Research','Browse dated editions of the world’s richest people and their net worth estimates.','<h1>Wealth rankings by date</h1><p>Each edition preserves its original values and source date.</p><p>'+link('/richest-people/'+DATE+'/',LABEL+' · Top 100 richest people')+'</p>')
companies={}
for d in D:
 for c in d['companies']:
  row=companies.setdefault(c['cik'],dict(company=c['company'].replace(' (Class A)','').replace(' (Class B)','').replace(' (Class C)',''),sector=c['sector'],tickers=[],people=[]))
  if c['ticker'] not in row['tickers']:row['tickers'].append(c['ticker'])
  if d not in row['people']:row['people'].append(d)
assert len(companies)==500,('Expected 500 companies',len(companies))
def company_sort_key(company):
 # Photos first, then the highest sourced personal wealth estimate among co-leaders.
 # Missing estimates follow known estimates; company name provides a stable tie-break.
 photographed=any(portrait_data(d).get('src') for d in company['people'])
 values=[]
 for d in company['people']:
  amount=wealth(d)[0].replace(',','')
  match=re.fullmatch(r'\$([0-9]+(?:\.[0-9]+)?)([TBMK]?)',amount.strip(),re.I)
  if match:values.append(float(match[1])*{'T':1e12,'B':1e9,'M':1e6,'K':1e3,'':1}[match[2].upper()])
 return (not photographed,-max(values,default=-1),company['company'].casefold())
rows=''.join('<tr class="company-row"><td class="company-cell">'+E(c['company'])+'<span class="note">'+E(', '.join(c['tickers']))+'</span></td><td>'+''.join(person_cell(d) for d in c['people'])+'</td><td class="hide-mobile">'+E(c['sector'])+'</td></tr>' for c in sorted(companies.values(),key=company_sort_key))
directory='<span class="eyebrow">Leadership & wealth</span><h1>The people behind<br>the businesses.</h1><p class="lead">Explore S&P 500 CEOs and the world’s 100 richest people: their careers, background and the businesses behind their wealth.</p><section><h2>The world’s richest people</h2><p>Top 10 in our '+LABEL+' edition. '+link('/richest-people/','See all 100 →')+'</p>'+rank_table(R[:10])+'</section><section id="sp500"><h2>All S&P 500 company leaders</h2><p>Age is calculated as of '+LABEL+'. Wealth uses the latest cited estimate available, with its date shown. Figures are not live asset valuations. 500 companies, including separate links for co-CEOs. Multiple share classes are grouped under the same company.</p><p class="note">Sorted by available CEO photo, then highest cited net worth. Unavailable estimates appear last within each group.</p><input class="search" aria-label="Search companies or CEOs" placeholder="Search by company, CEO, ticker or sector" data-filter=".company-row"><div class="rank-wrap"><table><thead><tr><th>Company</th><th>Leader, age & approximate net worth</th><th class="hide-mobile">Sector</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="note">Membership: '+link('https://en.wikipedia.org/wiki/List_of_S%26P_500_companies','S&P 500 constituent list')+'. Leadership records: '+link('https://ceotracker.co.uk/sp500','CEO Tracker and its linked SEC filings')+', with company announcements for recent additions. Source dates and further references appear in each profile.</p></section>'
page('/ceo/','S&P 500 CEO Profiles & Richest People | Stocks to Buy Now Research','Explore all 500 S&P 500 companies’ CEOs and the world’s top 100 richest people. Career backgrounds, biographies and dated wealth estimates.',directory,{'@type':'CollectionPage'})
editions=sorted([p.name for p in (OUT/'richest-people').iterdir() if p.is_dir() and re.fullmatch(r'\d{4}-\d{2}-\d{2}',p.name)],reverse=True)
page('/richest-people/archive/','Richest People Rankings by Date | Stocks to Buy Now Research','Browse dated wealth ranking editions.','<h1>Wealth rankings by date</h1><p>Each edition preserves its values and source date.</p><ul>'+''.join('<li>'+link('/richest-people/'+e+'/',e+' · Top 100 richest people')+'</li>' for e in editions)+'</ul>')
paths += ['/richest-people/'+e+'/' for e in editions]
# Include only canonical latest profiles and distinct ranking editions in the sitemap.
sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+E(HOST+u)+'</loc><lastmod>'+DATE+'</lastmod></url>' for u in sorted(set(paths)))+'</urlset>'
(OUT/'ceo/sitemap.xml').write_text(sitemap)
(P/'production/manifest.json').write_text(json.dumps(dict(date=DATE,people=len(D),companies=len(companies),ranking=len(R),biographies=sum(bool(biography(d)[0]) for d in D),pages=sorted(set(paths))),indent=2))
(P/'production/people-index.json').write_text(json.dumps([dict(name=d['display'],url=d['url'],companies=[c['ticker'] for c in d['companies']],biography=bool(biography(d)[0]),wiki=d['wiki'].get('title'),portrait=bool(portrait_data(d).get('src'))) for d in D],indent=2))
print('Built',len(D),'people,',len(companies),'companies,',len(R),'ranking entries;',len(paths),'indexable pages')
