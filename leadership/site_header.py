"""Static adapter for the shared site's navigation data and CSS."""
import json,html
from pathlib import Path
P=Path(__file__).parent;E=html.escape

def render_header(path):
 groups=json.loads((P/'header-navigation.json').read_text())
 menu=''
 for g in groups:
  ident='menu-'+g['name'].lower()
  links=''.join('<a href="'+E('/'+x['href'] if x['href'].startswith('#') else x['href'])+'"><span>'+E(x['label'])+'<span aria-hidden="true">↗</span></span><small>'+E(x['detail'].replace('—',','))+'</small></a>' for x in g['links'])
  menu+='<div class="site-group"><button type="button" class="site-trigger" aria-expanded="false" aria-controls="'+ident+'">'+E(g['name'])+'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button><div id="'+ident+'" hidden class="site-panel"><div class="site-intro"><span>EXPLORE / '+E(g['name'].upper())+'</span><h2>'+E(g['intro'])+'</h2><p>'+E(g['description'])+'</p><span class="site-arrow">↗</span></div><div class="site-links">'+links+'</div></div></div>'
 header='<header class="site-header"><nav class="site-nav" aria-label="Main navigation"><a class="site-brand" href="/"><img src="/_leadership-assets/robot.png" alt="Stocks To Buy Now Research" width="38" height="38"><span class="site-brandText">Stocks To Buy Now<b class="site-brandResearch">Research</b></span></a><div id="site-navigation-links" class="site-menu">'+menu+'<a class="site-mobileContact" href="mailto:support@stockstobuynow.ai">Contact the team ↗</a></div><div class="site-actions"><a class="site-download site-account-link" href="/login/">Sign In</a><a class="site-download site-signup" href="/login/?next=%2Fcontinue%2F">Sign Up</a><button class="site-toggle" aria-label="Toggle navigation" aria-expanded="false" aria-controls="site-navigation-links"><b>Explore</b><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 6h14 M3 14h14"/></svg></button></div></nav></header>'
 tabs=[('/ceo/','CEO directory'),('/richest-people/','World’s richest'),('/richest-people/archive/','Past rankings')]
 active='/richest-people/archive/' if path.startswith('/richest-people/archive') else '/richest-people/' if path.startswith('/richest-people') else '/ceo/'
 return header+'<nav class="section-nav" aria-label="Leadership and wealth">'+''.join('<a href="'+u+'"'+(' aria-current="page"' if u==active else '')+'>'+t+'</a>' for u,t in tabs)+'</nav>'
