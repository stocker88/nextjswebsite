const fs=require('fs'),assert=require('node:assert/strict'),ts=require('typescript');
function load(file){const m={exports:{}};new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m.exports,require);return m.exports;}
const {mergeResearchSnapshots,readableResearchDate}=load('lib/research-freshness.ts');
const old={symbol:'CRWV',updatedAt:'2026-11-01',financials:[{date:'2025-12-31',revenue:5}],peers:[],detail:{priceDate:'2026-12-09'}};
const fresh={...old,updatedAt:'2026-12-10',detail:{priceDate:'2026-12-08'},quarterlyFinancials:[{date:'2026-09-30',revenue:2}]};
assert.equal(mergeResearchSnapshots(old,fresh).detail.priceDate,'2026-12-09');assert.equal(mergeResearchSnapshots(old,fresh).quarterlyFinancials[0].date,'2026-09-30');assert.equal(mergeResearchSnapshots(old,fresh).financials.length,1);assert.equal(readableResearchDate('2026-12-12'),'December 12, 2026');
const {catalystLinks,selectCatalysts}=load('lib/stock-catalyst-feed.ts');
const rows=catalystLinks([{id:'old',title:'Old',slug:'old',sessionDate:'2026-11-12',symbols:['crwv']},{id:'new',title:'New',slug:'new',sessionDate:'2026-12-10',symbols:['CRWV']}],'briefing');assert.equal(selectCatalysts(rows,'CRWV')[0].id,'new');assert.equal(selectCatalysts([...rows,rows[0]],'CRWV').length,2);assert.equal(selectCatalysts(rows,'NVDA').length,0);
console.log('PASS newest cross-tagged research, date formatting, independent financial/price selection');
