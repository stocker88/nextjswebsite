const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const events=[],timers=new Map(),listeners={},elements=[];let timerId=0,intersection,mutation;
class Element {
 constructor(text,placement='prediction_content'){this.textContent=text;this.placement=placement;this.isConnected=true;this.shown=true;}
 closest(q){if(q==='a[href],button')return this;if(q==='[data-conversion-placement]')return this;return null;}
 getAttribute(){return this.placement;}
 getClientRects(){return this.shown?[{}]:[];}
}
class Anchor extends Element {constructor(href,text,placement){super(text,placement);this.href=href;}}
const document={visibilityState:'visible',body:{},querySelector:()=>null,querySelectorAll:q=>elements.filter(e=>q==='[data-app-store-picker]'?e.picker:!e.picker),addEventListener:(k,f)=>listeners[k]=f,removeEventListener:k=>delete listeners[k]};
const window={location:{pathname:'/prediction/tesla-stock-price-prediction/2030/'}};
const moduleExports={};
const context={exports:moduleExports,require:name=>name==='react-ga4'?{default:{event:(...a)=>events.push(a)}}:name==='./analytics'?{initializeAnalytics(){},appDownloadStore:raw=>raw.includes('apps.apple.com')?'apple':null,SITE_VERSION:'test'}:{isDesktopDevice:()=>true},
 window,location:{origin:'https://www.stockstobuynow.ai'},document,navigator:{},Element,HTMLAnchorElement:Anchor,URL,
 setTimeout:f=>{timers.set(++timerId,f);return timerId;},clearTimeout:id=>timers.delete(id),
 IntersectionObserver:class {constructor(f){intersection=f;}observe(){}disconnect(){}},MutationObserver:class{constructor(f){mutation=f;}observe(){}disconnect(){}}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/prediction-conversions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,context);
const api=context.exports,tick=()=>{const pending=[...timers.values()];timers.clear();pending.forEach(f=>f());};
const signup=new Anchor('/login/?next=%2Fcontinue%2F','Sign Up','header'),store=new Anchor('https://apps.apple.com/us/app/id1565527320','Get the iPhone app','prediction_research_cta');elements.push(signup,store);
let stop=api.installPredictionConversions();
intersection([{target:signup,isIntersecting:true,intersectionRatio:.49}]);tick();assert.equal(events.length,0);
intersection([{target:signup,isIntersecting:true,intersectionRatio:.7}]);assert.equal(events.length,0);tick();assert.equal(events[0][0],'cta_impression');
intersection([{target:signup,isIntersecting:true,intersectionRatio:1}]);tick();assert.equal(events.length,1);
intersection([{target:store,isIntersecting:true,intersectionRatio:1}]);document.visibilityState='hidden';listeners.visibilitychange();tick();assert.equal(events.length,1);
document.visibilityState='visible';listeners.visibilitychange();tick();assert.equal(events.length,2);
const covered=new Anchor('/login/','Sign Up','covered');elements.push(covered);mutation();document.querySelector=()=>({contains:()=>false});intersection([{target:covered,isIntersecting:true,intersectionRatio:1}]);tick();assert.equal(events.length,2,'Modal-covered buttons do not count');document.querySelector=()=>null;covered.isConnected=false;
listeners.click({target:signup});assert.equal(events.at(-1)[0],'sign_up_click');
listeners.click({target:store});assert.equal(events.length,3,'Store clicks remain owned by existing tracker');
const picker=new Element('', 'stock_peer_analysis');picker.picker=true;elements.push(picker);mutation();mutation();assert.equal(events.filter(e=>e[0]==='app_store_picker_open').length,1);
stop();assert.equal(Object.keys(listeners).length,0);
window.location.pathname='/es/prediction/tesla-stock-price-prediction/2030/';api.installPredictionConversions();api.trackPredictionConversion('sign_up_click','header','signup');assert.equal(events.length,4);assert.equal(Object.keys(listeners).length,0);
window.location.pathname='/stocks/TSLA/';api.installPredictionConversions();assert.equal(Object.keys(listeners).length,0);
window.location.pathname='/prediction/tesla-stock-price-prediction/2035/';stop=api.installPredictionConversions();intersection([{target:signup,isIntersecting:true,intersectionRatio:1}]);tick();assert.equal(events.length,6,'new route has a new picker and CTA impression');stop();
for(const [,params] of events){assert(!('link_url' in params));assert(!params.page_path.includes('?'));assert.equal(params.page_type,'stock_prediction');}
console.log('Prediction conversion tracking: visibility duration/threshold, deduplication, hidden-tab pause, route reset, picker opens, signup clicks, store-click separation and English-only scope passed.');
