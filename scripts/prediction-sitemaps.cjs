const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const host='https://www.stockstobuynow.ai';
function generate(out,preview=false){
 const base=path.join(out,'prediction'),groups=new Map(),modified=new Map(),researchDates=new Map();
 for(const file of ['market-briefings','mover-research']){try{for(const a of JSON.parse(fs.readFileSync(path.join(__dirname,'../data/'+file+'.json'),'utf8'))){for(const symbol of [...(a.symbols||[]),a.symbol||'']){const key=symbol.toUpperCase(),date=a.updatedAt||a.publishedAt;if(date&&date>(researchDates.get(key)||'')&&Date.parse(date)<=Date.now())researchDates.set(key,date);}}}catch{}}

 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())walk(file);else if(e.name==='index.html'){
  const html=fs.readFileSync(file,'utf8');if(/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html))continue;
  // Detach the small URL from V8's sliced string so the full page can be collected.
  const match=html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
  const url=match?Buffer.from(match,'utf8').toString('utf8'):undefined;assert(url&&url.startsWith(host+'/prediction/'),'Missing canonical '+file);
  assert(!/stock-price-prediction\/20\d\d/.test(url),'Legacy year in sitemap');
  const group=url.match(/stock-price-prediction-(20\d\d)\/$/)?.[1]||url.match(/\/(today|tomorrow|next-week|next-month)\/$/)?.[1]||'overview';
  if(!groups.has(group))groups.set(group,new Set());groups.get(group).add(url);
  const embedded=html.match(/<script\b[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if(embedded){try{const p=JSON.parse(embedded).props?.pageProps||{},dates=[html.match(/property="article:modified_time" content="([^"\s]+)"/)?.[1],p.detail?.priceDate,p.bundle?.snapshot?.detail?.priceDate,...(p.bundle?.snapshot?.quarterlyFinancials||[]).map(r=>r.date),...(p.bundle?.snapshot?.financials||[]).map(r=>r.date),researchDates.get(p.stock?.ticker||p.detail?.symbol)].filter(d=>typeof d==='string'&&Number.isFinite(Date.parse(d))&&Date.parse(d)<=Date.now()).sort();if(dates.length)modified.set(url,dates.at(-1).slice(0,10));}catch{}}

 }}}walk(base);
 assert((groups.get('2035')?.size||0)>(preview?0:2700),'2035 coverage unexpectedly reduced');
 const indexes=[];for(const [group,urls]of groups){const file='sitemap-'+group+'.xml';const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...urls].sort().map(url=>'<url><loc>'+url+'</loc>'+(modified.has(url)?'<lastmod>'+modified.get(url)+'</lastmod>':'')+'</url>').join('')+'</urlset>';fs.writeFileSync(path.join(base,file),xml);indexes.push(host+'/prediction/'+file);
  if(group==='2035'){fs.mkdirSync(path.join(out,'sitemaps'),{recursive:true});fs.writeFileSync(path.join(out,'sitemaps/predictions-2035.xml'),xml);}
 }
 fs.writeFileSync(path.join(base,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+indexes.sort().map(url=>'<sitemap><loc>'+url+'</loc></sitemap>').join('')+'</sitemapindex>');
 const coverage=Object.fromEntries([...groups].map(([k,v])=>[k,v.size]));console.log('Canonical sitemap coverage:',JSON.stringify(coverage));return coverage;
}
module.exports={generate};
