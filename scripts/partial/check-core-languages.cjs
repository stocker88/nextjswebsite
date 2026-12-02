const fs=require('fs'),assert=require('node:assert/strict');
const locales=['en','es','fr','de','ja','ko','it','pt','ar','hi'];
for(const lang of locales)for(const page of ['','login/','membership/','ultra/','account/','continue/']){
 const route=(lang==='en'?'':lang+'/')+page;
 const html=fs.readFileSync('core-languages-out/'+route+'index.html','utf8');
 assert.match(html,new RegExp('<html[^>]*lang="'+lang+'"'));
 if(lang==='ar')assert.match(html,/<html[^>]*dir="rtl"/);
 assert.ok(html.includes('https://www.stockstobuynow.ai/'+route),'canonical '+route);
 if(page)assert.match(html,/noindex/,'account route must stay private: '+route);
 else {assert.match(html,/site-header is-home/,'homepage header '+route);assert.doesNotMatch(html,/<meta name="robots" content="noindex/);for(const alternate of locales)assert.ok(html.includes('hrefLang="'+alternate+'"')||html.includes('hreflang="'+alternate+'"'));}
}
const sitemap=fs.readFileSync('core-languages-out/sitemaps/core-languages.xml','utf8');
assert.equal((sitemap.match(/<loc>/g)||[]).length,10);assert.doesNotMatch(sitemap,/login|membership|account/);
console.log('60 core routes: document language, RTL, canonicals, hreflang and private-page indexing rules passed');

const shared=fs.readFileSync('core-languages-out/s/index.html','utf8');
assert.match(shared,/hero-learn-link/);
assert.ok((shared.match(/Learn for free/g)||[]).length>=2,'Both shared landing CTAs');
assert.match(shared,/noindex,nofollow/);
console.log('Shared landing has mobile and desktop Learn for free CTAs and stays noindex');
