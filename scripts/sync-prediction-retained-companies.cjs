// Preserve published ticker URLs for companies outside the rotating IWV universe.
// cached=1 only reads existing approved research; it does not request provider work.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),symbols=['SVM','XTIA'];
async function main(){
 for(const symbol of symbols){
  const file=path.join(root,'public/earnings-data',symbol+'.json');
  try{
   const response=await fetch('https://us-central1-stocker-fcda2.cloudfunctions.net/earningsCalendar?symbol='+symbol+'&cached=1',{signal:AbortSignal.timeout(60000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const next=await response.json();
   if(next.symbol!==symbol||!next.name||!(next.price>0)||!Array.isArray(next.prices)||next.prices.length<31||!Array.isArray(next.history)||!Number.isFinite(Date.parse(next.priceDate)))throw Error('Invalid saved research');
   const current=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
   if(!current||next.priceDate>current.priceDate||(next.priceDate===current.priceDate&&next.updatedAt>=current.updatedAt))fs.writeFileSync(file,JSON.stringify(next));
   console.log('Retained prediction company',symbol,next.priceDate);
  }catch(error){if(!fs.existsSync(file))throw error;console.warn('Retaining previous company',symbol,error.message);}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
