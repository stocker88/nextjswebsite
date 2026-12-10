const functions=require('firebase-functions');
const {admin}=require('../utils/firebase');
const {createEarningsStorage}=require('./earningsStorage');
const {loadCompanyResearch,loadReportSource}=require('./earningsCalendar');
const {extraTechnicals}=require('./stockResearchSnapshotCore');
const {financials}=require('./iwvFinancials');
const universe=require('./iwv-universe.json');
const allowed=new Set(universe.stocks.map(s=>s.symbol));
const store=createEarningsStorage(admin.storage().bucket());
const REFRESH_AGE=86400000;
exports.iwvResearchSnapshot=functions.runWith({timeoutSeconds:180,memory:'512MB',maxInstances:8}).https.onRequest(async(req,res)=>{
 res.set('Access-Control-Allow-Origin','https://www.stockstobuynow.ai');
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 const symbol=String(req.query.symbol||'');if(!allowed.has(symbol))return res.status(400).json({error:'Unsupported IWV holding'});
 const key='iwv-research/'+symbol;
 try{
  const old=await store.read(key);
  res.set('Cache-Control','public, max-age=3600');
  if(old?.schemaVersion===2&&Date.now()-Date.parse(old.updatedAt)<REFRESH_AGE)return res.json(old);
  if(!await store.claim(key))return old?res.json(old):res.status(503).json({error:'Refresh pending'});
  const detail=await loadCompanyResearch(symbol);
  if(!detail?.prices?.length||!detail.priceDate)throw new Error('Price history unavailable');
  let rows=old?.financials||[],quarterly=old?.quarterlyFinancials||[];const missing=[];
  // Check for newly reported quarters daily, retaining the last good periods.
  let financialsUpdatedAt=old?.financialsUpdatedAt||null;
  if(old?.schemaVersion!==2||!financialsUpdatedAt||Date.now()-Date.parse(financialsUpdatedAt)>86400000){
   for(const period of ["annual","quarter"]){
   const sources=await Promise.all(['income-statement','balance-sheet-statement','cash-flow-statement'].map(async endpoint=>{try{return await loadReportSource(endpoint,{symbol,period,limit:period==="quarter"?12:5});}catch{missing.push(endpoint);return [];}}));
   const next=financials(...sources,period);
   if(next.length){if(period==="annual")rows=next;else quarterly=next;}
   }
   if(!missing.length)financialsUpdatedAt=new Date().toISOString();
  }
  const data={schemaVersion:2,symbol,detail,financials:rows,quarterlyFinancials:quarterly,financialsUpdatedAt,shortInterest:null,technicals:extraTechnicals(detail.prices),peers:(detail.peers||[]).map(p=>({...p,detail:null,financials:[]})),unavailable:missing,updatedAt:new Date().toISOString(),universe:{label:universe.label,asOf:universe.asOf}};
  await store.save(key,data);return res.json(data);
 }catch(e){console.warn('IWV research failed',symbol,e.message);return res.status(503).json({error:'Research temporarily unavailable'});}
});
