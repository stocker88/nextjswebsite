'use strict';
const crypto=require('node:crypto');
const ADMINS=new Set(['VJ3byB7ZmJPnDjp0mJqbr6AycUU2','JQEXmlYveAVQIaWgyqZimZ2IGPX2']);
const ROOT='adminSignalSources/institutionalApiV1';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const txt=(v,n=24000)=>typeof v==='string'?v.slice(0,n):null;
function leg(d){
 if(!d||typeof d!=='object'||typeof d.ticker!=='string'||typeof d.isCall!=='boolean'||!Number.isFinite(d.strike)||d.strike<=0||typeof d.maturity!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.maturity))return null;
 return {ticker:d.ticker.slice(0,24).toUpperCase(),isCall:d.isCall,strike:d.strike,maturity:d.maturity,premium:Number.isFinite(d.premium)?d.premium:null,quantity:Number.isInteger(d.quantity)&&d.quantity>0?d.quantity:1};
}
function publication(uid,path,d,{kind='post',isOptions=false,postId=null}={}){
 if(!ADMINS.has(uid)||!d||d.isDeleted===true||d.isDraft===true||d.status==='draft'||d.optionMoveReport)return null;
 if(!/^(posts|insightOptions)\/[^/]+(?:\/comments\/[^/]+)?$/.test(path))return null;
 if((d.author_user_id||d.user_id||d.userId)!==uid)return null;
 const raw=d.optionSignal;const legs=(raw?.version===2&&Array.isArray(raw.legs)?raw.legs:[raw]).map(leg).filter(Boolean);
 const symbols=[...new Set([...(Array.isArray(d.symbols)?d.symbols:[]),d.symbol1,d.stock_id,...legs.map(l=>l.ticker)].filter(s=>typeof s==='string'&&/^[a-z0-9.^=-]{1,24}$/i.test(s)).map(s=>s.toUpperCase()))];
 return {verifiedPublisher:true,publisherUid:uid,sourcePath:path,kind,postId,parentId:txt(d.parentId,128),isOptions:isOptions||d.isOptions===true||legs.length>0,symbols,title:txt(d.title,500),text:txt(d.text)||'',optionLegs:legs,publishedAt:new Date().toISOString()};
}
module.exports={publication,ROOT,hash,ADMINS};
