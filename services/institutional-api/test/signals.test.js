const test=require('node:test'),assert=require('node:assert/strict');
const {searchQuery,pageSignals}=require('../signals');
const {filters}=require('../feeds');
const row=(sequence,extra={})=>({sequence,signal:{id:'s'+sequence,category:'stock_research',symbols:['MU'],title:'Market outlook',research:'Published research'},...extra});
test('current signals search combines symbol, category and text filters',()=>{
 const r=pageSignals([row(1),row(2,{removed:true}),row(3,{signal:{category:'ultra_option',symbols:['AMD'],title:'Other'}})],0,100,filters({symbols:'MU',categories:'stock_research'}),searchQuery(' MARKET '));
 assert.equal(r.data.length,1);assert.equal(r.data[0].id,'s1');assert.equal(r.next_cursor,'3');assert.equal(r.has_more,false);
});
test('bounded snapshot scans advance over nonmatches',()=>{
 const rows=Array.from({length:501},(_,i)=>row(i+1));
 const r=pageSignals(rows,0,100,filters({}),'absent');
 assert.equal(r.data.length,0);assert.equal(r.next_cursor,'500');assert.equal(r.has_more,true);
 const first=pageSignals(rows,0,2,filters({}),'');assert.equal(first.next_cursor,'2');assert.equal(first.has_more,true);
});
test('search is literal, validated, and not a regular expression',()=>{
 for(const q of ['',[],{},'a'.repeat(201)])assert.throws(()=>searchQuery(q),{status:400});
 assert.equal(searchQuery(undefined),'');
 assert.equal(pageSignals([row(1)],0,10,filters({}),'.*').data.length,0);
});
