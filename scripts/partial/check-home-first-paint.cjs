// Check the exported HTML, not only React's post-hydration state.
const fs=require('fs'),assert=require('assert'),vm=require('vm');
for(const locale of ['', 'es','fr','de','ja','ko']){
 const html=fs.readFileSync(`home-footer-out/${locale?locale+'/':''}index.html`,'utf8');
 const head=html.slice(0,html.indexOf('<body'));
 assert(head.includes('.device-only-desktop'),'Missing first-paint device CSS: '+locale);
 const script=[...head.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('dataset.desktopDevice'));
 assert(script,'Missing pre-paint device detection: '+locale);
 for(const [navigator,desktop] of [[{userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:0},'true'],[{userAgent:'Windows NT',platform:'Win32',maxTouchPoints:0},'true'],[{userAgent:'iPhone Mobile',platform:'iPhone',maxTouchPoints:5},'false'],[{userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:5},'false'],[{userAgent:'Android Mobile',platform:'Linux',maxTouchPoints:5},'false']]){
  const document={documentElement:{dataset:{}}};vm.runInNewContext(script,{navigator,document});assert.equal(document.documentElement.dataset.desktopDevice,desktop);
 }
 assert(/class="[^"]*introTrust[^\"]*"/.test(html),'Reviews must be rendered without auth: '+locale);
 assert(html.includes('device-only-desktop desktop-signup'),'Desktop signup must exist before hydration: '+locale);
}
console.log('Six homepages: pre-paint device selection, desktop signup and review section passed');
