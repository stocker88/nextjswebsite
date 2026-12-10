// Refresh explicitly added listings through the existing guarded company service.
const fs=require('node:fs'),path=require('node:path');
(async()=>{for(const symbol of ['ANT']){
 const r=await fetch('https://us-central1-stocker-fcda2.cloudfunctions.net/earningsCalendar?symbol='+symbol,{signal:AbortSignal.timeout(90000)});
 if(!r.ok)throw new Error(symbol+': research HTTP '+r.status);
 const d=await r.json();
 if(d.symbol!==symbol||!Array.isArray(d.prices)||!Array.isArray(d.history)||!(d.price>0)||!d.priceDate)throw new Error(symbol+': invalid research');
 const file=path.join(__dirname,'../public/earnings-data',symbol+'.json');
 const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 if(!old||d.updatedAt>=old.updatedAt)fs.writeFileSync(file,JSON.stringify(d));
 console.log('Refreshed',symbol,d.priceDate,d.prices.length,'price observations');
}})().catch(e=>{console.error(e.message);process.exitCode=1});
