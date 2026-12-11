const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f);
const p=require('../lib/prediction-periods.ts');
const detail={price:100,priceDate:'2026-11-23',prices:Array.from({length:61},(_,i)=>({date:new Date(Date.UTC(2026,8,23+i)).toISOString().slice(0,10),close:100*Math.exp(i%2?.01:0)}))};
assert.equal(p.horizonEnd('tomorrow','2026-11-25'),'2026-11-27');
assert.equal(p.horizonEnd('tomorrow','2026-12-24'),'2026-12-28');
assert.equal(p.horizonEnd('tomorrow','2027-12-30'),'2027-12-31');
assert.equal(p.scenarioStocks.length,4);assert.equal(p.periods.length,10);
assert.equal(p.growthPrice(100,2,10,-3),100*1.1**2*.97**2);
assert.equal(p.projection(detail,'today','2026-11-24'),null);
assert.equal(p.projection({...detail,priceDate:'2026-10-01'},'2030','2026-11-24'),null);
assert.equal(p.projection({...detail,priceDate:'2026-11-25'},'2030','2026-11-24'),null);
assert.equal(p.projection(detail,'2026','2027-01-01'),null);
assert.equal(p.volatility({...detail,prices:detail.prices.slice(0,5)},'2026-11-23'),null);
assert.equal(p.volatility({...detail,prices:detail.prices.map((v,i)=>({...v,close:i===40?500:v.close}))},'2026-11-23'),null);
const short=p.projection(detail,'next-month','2026-11-24');assert(short&&!short.long);assert.equal(short.values[1],100);assert(short.values[0]<100&&short.values[2]>100);
const long=p.projection(detail,'2030','2026-11-24');assert(long.long);assert.equal(long.points[0].central,100);assert.equal(long.points.at(-1).central,long.values[1]);
assert(long.values[0]<long.values[1]&&long.values[1]<long.values[2]);
assert.equal(p.projection(detail,'2030','2026-11-24',0,0).values[1],100);
const urls=p.scenarioStocks.flatMap(s=>p.periods.map(h=>p.periodPath(s,h.id)));assert.equal(new Set(urls).size,40);
assert(urls.every(u=>/^\/prediction\/.+-stock-price-prediction(?:\/(?:today|tomorrow|next-week|next-month)|-20\d\d)\/$/.test(u)));
console.log('Prediction periods: 40 unique routes; model math, stale/future dates, insufficient history and possible split guards passed.');

for(const [symbol,target] of Object.entries(p.upside2030)){const m=p.projection({...detail,symbol},'2030','2026-11-24');assert(Math.abs(m.values[1]-(p.isTechnology({symbol})?detail.price*6:target))<1e-6);assert(m.values[0]<detail.price,'Upside goal must not become a floor');assert(m.values[2]>m.values[1]);assert.equal(m.labels[1],'Upside scenario');assert.equal(p.projection({...detail,symbol},'2030','2026-11-24',0,0).values[1],100);}
console.log('2030 upside goals: reverse-calculated growth, independent downside, stretch and slider overrides passed.');

const cache=require('../lib/prediction-cache-server.ts');
const eligible=cache.cachedPredictionStocks();assert(eligible.length>=4);
const allUrls=eligible.flatMap(s=>p.periods.map(h=>p.periodPath(s,h.id)));
assert.equal(new Set(allUrls).size,eligible.length*10);
for(const stock of eligible){assert(cache.cachedPredictionDetail(stock.ticker));assert(p.predictionContext(stock,cache.cachedPredictionDetail(stock.ticker)).check);}
const daily={...detail,prices:Array.from({length:1500},(_,i)=>({date:new Date(Date.UTC(2022,9,17+i)).toISOString().slice(0,10),close:i+1,volume:null}))};
const longHistory=p.historyForPeriod(daily,'2030','2026-11-24'),monthHistory=p.historyForPeriod(daily,'next-month','2026-11-24');
assert(longHistory.length>1000);assert(longHistory.every(p=>p.date>='2023-11-24'&&p.date<='2026-11-24'));
assert(monthHistory.length>=365&&monthHistory.length<=366);assert(monthHistory[0].date==='2025-11-24');
assert.equal(p.historyForPeriod(detail,'2030','2026-11-24').length,detail.prices.length);
assert.equal(p.roundedPrice(.23),'$0.23');
console.log(`Cache coverage: ${eligible.length} companies / ${allUrls.length} routes; 3-year and 1-year history, limited-history fallback and low-price precision passed.`);

const {predictionSlug}=require('../lib/stock-predictions.ts');
const newCached=eligible.find(s=>s.slug.startsWith('cached-'));
if(newCached)assert.equal(predictionSlug(newCached),predictionSlug({...newCached,name:'A renamed company'}));
console.log('Cache-only URLs remain stable across company-name changes.');

// A selected scenario's controls change only that scenario, including the green default.
for(const index of [0,1,2]){
 const adjusted=p.projection(detail,'2030','2026-11-24',12,-2,index);
 assert(Math.abs(adjusted.values[index]-p.growthPrice(100,adjusted.years,12,-2))<1e-8);
 for(const other of [0,1,2].filter(i=>i!==index))assert.equal(adjusted.values[other],long.values[other]);
 const eps=100/10*Math.pow(1.12,adjusted.years),multiple=10*Math.pow(.98,adjusted.years);
 assert(Math.abs(eps*multiple-adjusted.values[index])<1e-8);
}
console.log('All scenario controls preserve other cases; projected EPS × P/E reconciles to price.');

const tech={...detail,symbol:'SNDK',sector:'Technology'};
const tech2030=p.projection(tech,'2030','2026-11-24');
assert(Math.abs(tech2030.values[1]-600)<1e-8);
assert(Math.abs(tech2030.values[2]-700)<1e-8);
for(const year of ['2027','2028','2029']){
 const earlier=p.projection(tech,year,'2026-11-24');
 assert(Math.abs(earlier.growthRates[1]-tech2030.growthRates[1])<1e-8);
 assert(Math.abs(earlier.growthRates[2]-tech2030.growthRates[2])<1e-8);
 assert(earlier.values[2]<tech2030.values[2]);
 assert.equal(earlier.values[0],p.projection({...detail,sector:'Healthcare'},year,'2026-11-24').values[0]);
}
for(const period of ['next-week','next-month'])assert.deepEqual(p.projection(tech,period,'2026-11-24').values,p.projection(detail,period,'2026-11-24').values);
const seo=require('../lib/prediction-seo.ts');
for(const language of ['en','es','de','fr','ja','ko']){
 const result=seo.predictionSeo('SanDisk','SNDK','2030',language,597.52);
 assert(!result.title.includes('$'));assert(result.description.includes('$600'));
 assert(!result.title.includes('Updated Daily'));
 assert(!seo.predictionSeo('SanDisk','SNDK','2030',language).title.includes('$'));
}
console.log('Technology 6x/7x endpoints, yearly compounding, unchanged downside and short horizons, and six-language rounded SEO passed.');

assert.equal(seo.predictionSeo('Micron Technology','MU','2030','en',2500).title,'This Will Be Micron Technology’s Stock Price in 2030');

for(const sector of ['Technology','Healthcare','Financial Services','Energy']){
 const detail2035={...detail,symbol:'TEST',sector};
 const model2035=p.projection(detail2035,'2035','2026-11-24');
 assert(Math.abs(model2035.values[2]-detail.price*30)<1e-7);
 assert(Math.abs(model2035.points.at(-1).high-detail.price*30)<1e-7);
 assert.equal(model2035.values[0],p.growthPrice(detail.price,model2035.years,-5,-5));
 assert.equal(model2035.values[1],p.growthPrice(detail.price,model2035.years,10,-3));
 assert.equal(p.projection(detail2035,'2035','2026-11-24',0,0,2).values[2],100);
}
const routes=require('../lib/localization/routes.ts');
assert.deepEqual(routes.availableLanguages('/prediction/test-stock-price-prediction/2035/'),['en']);
console.log('2035: 30x higher illustration across sectors; unchanged alternative cases and slider controls; English-only language availability.');

assert.equal(p.predictionPriceAgeLimit("2035","2026-12-06"),30);
assert.equal(p.predictionPriceAgeLimit("next-month","2026-12-06"),7);
assert(p.projection({...detail,priceDate:"2026-11-25"},"2035","2026-12-06"));
assert.equal(p.projection({...detail,priceDate:"2026-11-05"},"2035","2026-12-06"),null);
assert.equal(p.projection({...detail,priceDate:"2026-11-25"},"next-month","2026-12-06"),null);
console.log("Annual indexing recovery: dated 11-day reference retained, 31-day price and stale short-term models rejected.");
