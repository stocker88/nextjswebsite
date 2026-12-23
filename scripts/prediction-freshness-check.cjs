const fs=require('fs'),assert=require('node:assert/strict'),ts=require('typescript');
function load(file){const m={exports:{}};new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m.exports,require);return m.exports;}
const {mergeResearchSnapshots,readableResearchDate}=load('lib/research-freshness.ts');
const old={symbol:'CRWV',updatedAt:'2026-11-01',financials:[{date:'2025-12-31',revenue:5}],peers:[],detail:{priceDate:'2026-12-09'}};
const fresh={...old,updatedAt:'2026-12-10',detail:{priceDate:'2026-12-08'},quarterlyFinancials:[{date:'2026-09-30',revenue:2}]};
assert.equal(mergeResearchSnapshots(old,fresh).detail.priceDate,'2026-12-09');assert.equal(mergeResearchSnapshots(old,fresh).quarterlyFinancials[0].date,'2026-09-30');assert.equal(mergeResearchSnapshots(old,fresh).financials.length,1);assert.equal(readableResearchDate('2026-12-12'),'December 12, 2026');
const {catalystLinks,selectCatalysts}=load('lib/stock-catalyst-feed.ts');
const rows=catalystLinks([{id:'old',title:'Old',slug:'old',sessionDate:'2026-11-12',symbols:['crwv']},{id:'new',title:'New',slug:'new',sessionDate:'2026-12-10',symbols:['CRWV']}],'briefing');assert.equal(selectCatalysts(rows,'CRWV')[0].id,'new');assert.equal(selectCatalysts([...rows,rows[0]],'CRWV').length,2);assert.equal(selectCatalysts(rows,'NVDA').length,0);
console.log('PASS newest cross-tagged research, date formatting, independent financial/price selection');

const {refreshPredictionPrices}=load('lib/prediction-price-freshness.ts');
const oldPrices=Array.from({length:5},(_,i)=>({date:'2026-12-'+String(i+10),close:100+i,volume:1}));
const original={symbol:'MU',price:104,priceDate:'2026-12-14',prices:oldPrices,updatedAt:'2026-12-15',pe:10,technical:{rsi14:42}};
const points=[...oldPrices.map(p=>[p.date,p.close]),['2026-12-22',120]];
const advanced=refreshPredictionPrices(original,points,'2026-12-23');
assert.equal(advanced.price,120);assert.equal(advanced.priceDate,'2026-12-22');assert.equal(advanced.updatedAt,original.updatedAt);assert.equal(advanced.pe,10);assert.equal(advanced.technical.rsi14,null);
assert.equal(refreshPredictionPrices(original,points.map(([d,p])=>[d,p/2]),'2026-12-23'),original);
assert.equal(refreshPredictionPrices(original,points,'2026-12-14'),original);
console.log('PASS adjusted-price basis, no fabricated current date, preserved valuation provenance');
