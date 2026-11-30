const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),ts=require('typescript');
function moduleAt(file,context){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,{exports,...context});return exports;}
const stored=new Map(),window={location:{hostname:'www.stockstobuynow.ai',pathname:'/institutional-api/',search:''},localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)}};
const prefs=moduleAt('lib/analytics-preferences.ts',{window,URLSearchParams});
assert.equal(prefs.analyticsExcluded(),false);
window.location.search='?analytics=off';assert.equal(prefs.analyticsExcluded(),true);
window.location.search='';assert.equal(prefs.analyticsExcluded(),true);
assert.equal(window['ga-disable-G-JPXMZYD5DY'],true);
prefs.setAnalyticsExcluded(false);assert.equal(prefs.analyticsExcluded(),false);
window.location.hostname='127.0.0.1';assert.equal(prefs.analyticsExcluded(),true);
window.location.hostname='www.stockstobuynow.ai';
const events=[];
const tracking=moduleAt('lib/institutional-analytics.ts',{window,require:name=>name==='react-ga4'?{default:{event:(...args)=>events.push(args)},__esModule:true}:name==='./analytics-preferences'?prefs:{initializeAnalytics(){}}});
tracking.trackInstitutional('checkout_click');assert.equal(events.length,1);assert.equal(events[0][0],'institutional_checkout_click');
assert.deepEqual(Object.keys(events[0][1]).sort(),['detail','page_path','product']);
prefs.setAnalyticsExcluded(true);tracking.trackInstitutional('checkout_started');assert.equal(events.length,1);
console.log('Persistent browser opt-out, localhost exclusion, GA disable flag and minimal funnel payload verified.');
