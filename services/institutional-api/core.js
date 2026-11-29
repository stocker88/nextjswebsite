'use strict';
const crypto=require('node:crypto');
const ADMIN_IDS=new Set(['VJ3byB7ZmJPnDjp0mJqbr6AycUU2','JQEXmlYveAVQIaWgyqZimZ2IGPX2']);
const ROOT='adminSignalSources/institutionalApiV1';
const POLICY='institutional-api-2026-11-29';
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const text=(value,max=24000)=>typeof value==='string'?value.slice(0,max):null;
const numeric=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
function canonical(value){if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';return JSON.stringify(value);}
function timestamp(value){if(value?.toDate)return value.toDate().toISOString();if(value instanceof Date)return value.toISOString();if(typeof value==='number'&&Number.isFinite(value)){const d=new Date(value<1e12?value*1000:value);return Number.isNaN(d.getTime())?null:d.toISOString();}return typeof value==='string'&&!Number.isNaN(Date.parse(value))?new Date(value).toISOString():null;}
function optionLeg(leg){if(!leg||typeof leg!=='object')return null;const out={};for(const k of ['symbol','ticker','contractSymbol','expiration','expiry','type','side','action','optionType'])if(typeof leg[k]==='string')out[k]=leg[k].slice(0,100);for(const k of ['strike','premium','price','quantity'])if(numeric(leg[k])!==null)out[k]=leg[k];return Object.keys(out).length?out:null;}
function project(collection,id,d){
 // Community author fields are client-writable; never trust them for institutional delivery.
 if(collection!=='stocksToBuyAnalyst'||!d||d.status==='draft'||d.isDraft===true)return null;
 const stock=collection==='stocksToBuyAnalyst';
 if(!stock){
  if(!['posts','posts_options'].includes(collection)||!ADMIN_IDS.has(d.author_user_id)||d.optionMoveReport)return null;
  if(!(d.isOptionSignal===true||d.optionSignal===true||(d.optionSignal&&typeof d.optionSignal==='object')||(Array.isArray(d.optionSignals)&&d.optionSignals.length)))return null;
 }
 const symbols=[d.symbol1,...(Array.isArray(d.symbols)?d.symbols:[])].filter(x=>typeof x==='string'&&/^[A-Za-z0-9.^=-]{1,24}$/.test(x));
 if(stock&&!symbols.length)return null;
 const legs=(Array.isArray(d.optionLegs)?d.optionLegs:Array.isArray(d.optionSignals)?d.optionSignals:[]).slice(0,16).map(optionLeg).filter(Boolean);
 return {id:collection+':'+id,asset_class:stock?'equity':'options',symbols:[...new Set(symbols.map(x=>x.toUpperCase()))],company_name:text(d.companyName1,200),title:text(d.title,500),research:text(d.content)||text(d.text)||text(d.description),published_at:timestamp(d.recommendationTimeInt)||timestamp(d.timestampInt)||timestamp(d.createdAt)||timestamp(d.time),review_at:timestamp(d.targetDateInt),direction:typeof d.isShort==='boolean'?(d.isShort?'short':'long'):null,reference_price:numeric(d.initialPrice)??numeric(d.price1),target_price:numeric(d.targetPrice),risk_rating:numeric(d.risk),option_legs:legs};
}
function cursor(value,floor=0){if(value===undefined||value===null||value==='')return floor;if(typeof value!=='string'||!/^\d{1,16}$/.test(value))throw Object.assign(new Error('Invalid cursor.'),{status:400});const n=Number(value);if(!Number.isSafeInteger(n)||n<floor)throw Object.assign(new Error('Cursor precedes this subscription’s available history.'),{status:400});return n;}
function paidSubscription(s,{priceId,customerId,uid,now=Date.now()}){
 if(!s||s.status!=='active'||s.pause_collection||s.metadata?.institutional_uid!==uid||(typeof s.customer==='string'?s.customer:s.customer?.id)!==customerId)return false;
 const items=s.items?.data||[];if(items.length!==1)return false;
 const item=items[0],price=item.price;
 if(item.quantity!==1||price?.id!==priceId||price.unit_amount!==10000000||price.currency!=='usd'||price.recurring?.interval!=='month'||price.recurring?.interval_count!==1)return false;
 const end=s.current_period_end||item.current_period_end;
 if(!Number.isFinite(end)||end*1000<=now)return false;
 const invoice=s.latest_invoice;
 return !!invoice&&typeof invoice==='object'&&invoice.status==='paid'&&invoice.paid===true&&invoice.currency==='usd'&&invoice.amount_paid>=10000000;
}
function newKey(){const secret='stbn_live_'+crypto.randomBytes(32).toString('hex');return {secret,hash:sha(secret),prefix:secret.slice(0,18)};}
function limit(value){if(value===undefined)return 100;if(typeof value!=='string'||!/^\d+$/.test(value)||Number(value)<1||Number(value)>100)throw Object.assign(new Error('Limit must be between 1 and 100.'),{status:400});return Number(value);}
module.exports={ROOT,POLICY,sha,canonical,project,cursor,paidSubscription,newKey,limit};
