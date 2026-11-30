const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),Module=require('module'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const cache={};
function load(file){
 const name=path.join(root,file);if(cache[name])return cache[name].exports;
 const m=new Module(name);cache[name]=m;m.paths=Module._nodeModulePaths(root);
 const original=m.require.bind(m);m.require=id=>id.startsWith('.')?load(path.relative(root,path.resolve(path.dirname(name),id))+'.ts'):original(id);
 m._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,name);return m.exports;
}
const {fundHeatmap,fundHeatmapRows}=load('lib/fund-heatmap.ts');
const fund=fundHeatmap({id:'test',name:'Test',history:[{period:'2026-06-30',rows:[{symbol:'OLD',value:10}]},{period:'2026-09-30',rows:[{symbol:'NVDA',value:20},{symbol:'NVDA',value:30},{symbol:'BRK.B',value:40},{symbol:'CALL',value:100,securityType:'Call'},{symbol:'BAD',value:-1}]}]});
assert.deepEqual(fund.weights,{NVDA:50,'BRK-B':40});assert.equal(fund.period,'2026-09-30');
const quotes=[{symbol:'NVDA',weight:1,changes:{day:3,month:8},asOf:'2026-11-30'}];
const rows=fundHeatmapRows(fund,quotes);assert.equal(rows.length,2);assert.equal(rows[0].weight,50);assert.equal(rows[0].changes.day,3);assert.equal(rows[1].changes.day,null);assert.equal(rows[1].weight,40);assert.equal(quotes[0].weight,1);
const situational=fundHeatmap(require('../data/editorial/aschenbrenner-holdings.json'));
assert.equal(fundHeatmapRows(fund,[{...quotes[0],changes:{day:null,month:null}},...quotes])[0].changes.day,3);
assert.equal(fundHeatmapRows(fund,[...quotes,{...quotes[0],changes:{day:null,month:null}}])[0].changes.day,3);
assert.equal(situational.id,'situational');assert.equal(situational.period,'2026-09-30');assert.ok(Object.keys(situational.weights).length>0);
const detail=require('../data/editorial/aschenbrenner-holdings.json');
const calls=fundHeatmap(detail,'calls');
assert.equal(calls.source,detail);
assert.deepEqual(Object.keys(calls.weights).sort(),['BE','DRAM','NBIS','SNDK']);
assert.throws(()=>fundHeatmap(detail,'puts'),/No disclosed puts/);
const puts=fundHeatmap({id:'test',name:'Test',rows:[{symbol:'BE',value:10,securityType:'Put'},{symbol:'BE',value:20,securityType:'Call'}]},'puts');
assert.equal(puts.weights.BE,10);
assert.equal(fundHeatmapRows(puts,[{symbol:'BE',changes:{day:3},weight:1}])[0].changes.day,3);
assert.equal(Object.values(situational.weights).reduce((a,b)=>a+b,0),detail.history.find(h=>h.period==='2026-09-30').rows.filter(r=>r.securityType==='Share').reduce((a,r)=>a+r.value,0));
console.log('Fund heatmap: latest filing, aggregated equity weights, missing quotes, immutable quotes, and Situational Awareness checks passed.');
