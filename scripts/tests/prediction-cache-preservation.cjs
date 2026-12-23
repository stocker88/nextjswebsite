const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {publishSnapshot}=require('../lib/preserve-prediction-snapshot.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'prediction-cache-')),prices=path.join(dir,'prices'),financials=path.join(dir,'financials');
fs.mkdirSync(prices);fs.mkdirSync(financials);
try{
 const fresh={symbol:'MU',price:773.92,priceDate:'2026-12-22',updatedAt:'2026-12-22T23:53:00Z'};
 fs.writeFileSync(path.join(prices,'MU.json'),JSON.stringify(fresh));
 const old={symbol:'MU',updatedAt:'2026-12-23T01:00:00Z',financialsUpdatedAt:'2026-12-23T01:00:00Z',detail:{...fresh,price:739.08,priceDate:'2026-12-09',updatedAt:'2026-12-10T00:00:00Z'},quarterlyFinancials:[{date:'2026-12-03',revenue:1}]};
 publishSnapshot(old,prices,financials);
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(prices,'MU.json'))),fresh);
 assert.equal(JSON.parse(fs.readFileSync(path.join(financials,'MU.json'))).quarterlyFinancials[0].date,'2026-12-03');
 publishSnapshot({...old,financialsUpdatedAt:'2026-12-10',quarterlyFinancials:[],detail:{...fresh,priceDate:'2026-12-23',price:780}},prices,financials);
 assert.equal(JSON.parse(fs.readFileSync(path.join(prices,'MU.json'))).price,780);
 assert.equal(JSON.parse(fs.readFileSync(path.join(financials,'MU.json'))).quarterlyFinancials[0].date,'2026-12-03');
 console.log('PASS independent price/financial freshness; old cache cannot roll back either source');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
