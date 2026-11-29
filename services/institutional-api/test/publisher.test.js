const test=require('node:test'),assert=require('node:assert/strict');
const {publication}=require('../publisher'),{projections}=require('../feeds');
const uid='VJ3byB7ZmJPnDjp0mJqbr6AycUU2';
test('only authenticated allowlisted authors and visible paths create publisher records',()=>{
 const d={author_user_id:uid,text:'Market research',symbols:['mu']};
 assert.equal(publication('attacker','posts/a',d),null);
 assert.equal(publication(uid,'posts_deleted/a',d),null);
 assert.equal(publication(uid,'posts/a/comments_deleted/b',d),null);
 assert.equal(publication(uid,'posts/a',{...d,author_user_id:'other'}),null);
 const p=publication(uid,'posts/a',d);assert.deepEqual(projections('publisher','a',p).map(x=>x.category),['admin_stock','market_prediction']);
 assert.equal(projections('posts','a',p).length,0);
});
test('admin options contain structured attached parameters, not inferred contracts',()=>{
 const d={author_user_id:uid,text:'A rumor about MU',symbols:['mu'],optionSignal:{ticker:'MU',strike:100,maturity:'2027-01-15',premium:2,isCall:false}};
 const p=publication(uid,'insightOptions/a',d,{isOptions:true});const [s]=projections('publisher','a',p);
 assert.equal(s.category,'admin_option');assert.deepEqual(s.option_legs[0],{symbol:'MU',type:'put',strike:100,expiry:'2027-01-15',premium:2,quantity:1});
 assert(projections('publisher','a',p).some(s=>s.category==='rumor'));
 const no=publication(uid,'insightOptions/b',{...d,optionSignal:null},{isOptions:true});assert.equal(projections('publisher','b',no)[0].option_legs.length,0);
});
test('private metadata and forged publisher identities never reach feed',()=>{
 const p=publication(uid,'posts/a/comments/b',{user_id:uid,text:'Research reply',email:'secret',pushToken:'secret'},{kind:'reply',postId:'a'});
 assert(!JSON.stringify(p).includes('secret'));assert.equal(projections('publisher','b',p)[0].publication_kind,'reply');
 assert.equal(projections('publisher','b',{...p,publisherUid:'attacker'}).length,0);
 assert.equal(projections('publisher','b',{...p,isDeleted:true}).length,0);
});
