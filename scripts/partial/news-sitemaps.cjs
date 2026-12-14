// Refresh discovery for the isolated news release, retaining every unrelated URL.
const fs=require('node:fs'),path=require('node:path');
const SITE='https://www.stockstobuynow.ai';
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const blocks=xml=>[...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m=>m[0]);
const loc=block=>block.match(/<loc>([^<]+)<\/loc>/)?.[1];
function mergeEnglish(xml,entries){
 if(!xml.includes('<urlset')||!xml.includes('</urlset>'))throw Error('Invalid existing English sitemap');
 const replacements=new Map(entries.map(e=>[SITE+e.path,`<url><loc>${escape(SITE+e.path)}</loc><lastmod>${escape(e.updatedAt||e.publishedAt)}</lastmod></url>`]));
 const old=blocks(xml),seen=new Set();
 const merged=old.map(block=>{const url=loc(block);if(!url||!url.startsWith(SITE+'/'))throw Error('Unexpected existing sitemap URL');seen.add(url);return replacements.get(url)||block;});
 for(const [url,block] of replacements)if(!seen.has(url))merged.push(block);
 const header=xml.slice(0,xml.indexOf('>',xml.indexOf('<urlset'))+1);
 const out=header+merged.join('')+'</urlset>';
 if(merged.length>50000||Buffer.byteLength(out)>50*1024*1024)throw Error('English sitemap capacity exceeded; split before release');
 return out;
}
function newsXml(entries,previous,now=Date.now()){
 const eligible=e=>Number.isFinite(Date.parse(e.publishedAt))&&Date.parse(e.publishedAt)>=now-48*3600000&&Date.parse(e.publishedAt)<=now;
 const map=new Map();
 // Preserve current third-party sections (e.g. insider articles) already in the live news sitemap.
 for(const b of blocks(previous)){const publishedAt=b.match(/<news:publication_date>([^<]+)</)?.[1];if(eligible({publishedAt})&&loc(b)?.startsWith(SITE+'/'))map.set(loc(b),b);}
 for(const e of entries.filter(eligible))map.set(SITE+e.path,`<url><loc>${escape(SITE+e.path)}</loc><news:news><news:publication><news:name>Stocks To Buy Now Research</news:name><news:language>en</news:language></news:publication><news:publication_date>${escape(e.publishedAt)}</news:publication_date><news:title>${escape(e.title)}</news:title></news:news></url>`);
 if(map.size>1000)throw Error('News sitemap capacity exceeded; split before release');
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">'+[...map.values()].join('')+'</urlset>';
}
async function build(){
 const root=path.resolve(__dirname,'../..'),out=path.join(root,'mover-news-out');
 const read=file=>JSON.parse(fs.readFileSync(path.join(root,'data',file),'utf8'));
 const entries=[...read('mover-research.json').map(a=>({...a,path:'/news/'+a.slug+'/'})),...read('market-briefings.json').map(a=>({...a,path:(['premarket','post_close','weekly','market_outlook'].includes(a.kind)?'/news/briefings/':'/catalysts/')+a.slug+'/'}))];
 for(const e of entries){if(!Number.isFinite(Date.parse(e.publishedAt))||!e.title||!fs.existsSync(path.join(out,e.path,'index.html')))throw Error('Do not advertise an unbuilt article: '+e.path);}
 async function get(p){const r=await fetch(SITE+p,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Live sitemap unavailable '+p);return r.text();}
 const [index,english,news]=await Promise.all(['/sitemap.xml','/sitemaps/en-1.xml','/news-sitemap.xml'].map(get));
 if(!index.includes('<sitemapindex')||!index.includes(SITE+'/sitemaps/en-1.xml'))throw Error('Unexpected sitemap index');
 fs.mkdirSync(path.join(out,'sitemaps'),{recursive:true});
 fs.writeFileSync(path.join(out,'sitemap.xml'),index);
 fs.writeFileSync(path.join(out,'sitemaps/en-1.xml'),mergeEnglish(english,entries));
 fs.writeFileSync(path.join(out,'news-sitemap.xml'),newsXml(entries,news));
 console.log('Updated discovery for',entries.length,'built articles; unrelated sitemap URLs preserved.');
}
module.exports={mergeEnglish,newsXml};
if(require.main===module)build().catch(e=>{console.error(e.message);process.exitCode=1;});
