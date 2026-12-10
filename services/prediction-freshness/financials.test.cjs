const {test}=require('node:test'),assert=require('node:assert/strict');
const {financials}=require('./iwvFinancials');const {TTL}=require('./earningsCache');
test('separates annual and quarterly rows and matches currency and fiscal period',()=>{
 const income=[{date:'2026-09-30',period:'Q3',reportedCurrency:'USD',revenue:100,netIncome:20},{date:'2025-12-31',period:'FY',reportedCurrency:'USD',revenue:300}];
 assert.equal(financials(income,[],[]).length,1);
 const q=financials(income,[{date:'2026-09-30',period:'FY',reportedCurrency:'USD',totalAssets:900}],[],'quarter');assert.equal(q.length,1);assert.equal(q[0].assets,null);assert.equal(q[0].revenue,100);assert.equal(q[0].netMargin,.2);
 assert.equal(financials(income,[{date:'2026-09-30',period:'Q3',reportedCurrency:'EUR',totalAssets:900}],[],'quarter')[0].assets,null);
});
test('annual financial source refreshes daily',()=>assert.equal(TTL['income-statement'],86400000));
