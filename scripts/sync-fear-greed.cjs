// Shared by local builds and CI. Refresh daily; allow a retry after one hour when the source fails.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const filename=path.join(__dirname,'../lib/fear-greed.ts');
const compiled=new Module(filename,module);
compiled._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const TTL=20*60*60*1000;
const RETRY_TTL=60*60*1000;
const read=file=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return null;}};
function write(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(value)+'\n');fs.renameSync(file+'.tmp',file);}
async function sync({root=path.join(__dirname,'..'),fetcher=fetch,publishedFetcher=fetch,now=Date.now(),force=false,log=console.log}={}){
 const file=path.join(root,'data/fear-greed.json'),cache=path.join(root,'.cache/fear-greed/state.json');
 const state=read(cache)||{},saved=read(file);
 const valid=s=>compiled.exports.score(s?.score)!==null&&Number.isFinite(Date.parse(s?.timestamp));
 const candidates=[state.snapshot,saved].filter(valid).sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)||Date.parse(b.fetchedAt||b.timestamp)-Date.parse(a.fetchedAt||a.timestamp));
 let snapshot=candidates.length?compiled.exports.preserveFearGreedHistory(candidates[0],...candidates.slice(1).reverse()):null;
 if(snapshot){write(file,snapshot);write(path.join(root,'public/data/fear-greed.json'),snapshot);write(cache,{...state,snapshot});}
 const last=Math.max(Number(state.lastAttempt)||0,Date.parse(snapshot?.fetchedAt)||0);
 const interval=state.lastError?RETRY_TTL:TTL;
 if(!force&&last>0&&now-last<interval){log('Fear & Greed: using saved snapshot; next attempt '+new Date(last+interval).toISOString());return {updated:false,snapshot,failed:!!state.lastError};}
 // The deployed snapshot is a durable recovery copy if the CI cache expires.
 // Read it only when the daily refresh is due; a failure leaves local history intact.
 if(publishedFetcher)try{
  const response=await publishedFetcher('https://www.stockstobuynow.ai/fear-and-greed-index/data.json',{signal:AbortSignal.timeout(12000)});
  const published=response.ok?await response.json():null;
  if(valid(published)&&Date.parse(published.timestamp)<=now){
   const latest=!snapshot||Date.parse(published.timestamp)>Date.parse(snapshot.timestamp)?published:snapshot;
   snapshot=compiled.exports.preserveFearGreedHistory(latest,published,snapshot);
   write(file,snapshot);write(path.join(root,'public/data/fear-greed.json'),snapshot);
  }
 }catch{ /* Keep the local and restored-cache history. */ }
 // Persist failures too, so repeated deployments cannot hammer the provider.
 write(cache,{lastAttempt:now,snapshot});
 try{
  const response=await fetcher(compiled.exports.FINICA_URL,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('HTTP '+response.status);
  let next=compiled.exports.normalizeFinicaFearGreed(await response.json(),new Date(now));
  if(!next)throw Error('Invalid index response');
  if(now-Date.parse(next.timestamp)>5*86400000)throw Error('Source reading is more than five days old');
  if(snapshot&&Date.parse(next.timestamp)<Date.parse(snapshot.timestamp))throw Error('Provider returned an older reading');
  next=compiled.exports.preserveFearGreedHistory(next,snapshot);
  write(file,next);write(path.join(root,'public/data/fear-greed.json'),next);write(cache,{lastAttempt:now,snapshot:next});
  log('Saved CNN Fear & Greed via Finica, data date '+next.timestamp.slice(0,10));
  return {updated:true,snapshot:next};
 }catch(error){write(cache,{lastAttempt:now,snapshot,lastError:error.message});log('Fear & Greed snapshot unchanged: '+error.message);return {updated:false,snapshot,failed:true};}
}
module.exports={sync,TTL};
if(require.main===module)sync({force:process.env.FEAR_GREED_FORCE==='1'}).then(result=>{if(result.failed||!result.snapshot||Date.now()-Date.parse(result.snapshot.timestamp)>5*86400000){process.exitCode=1;return;}require('./render-fear-greed-share.cjs').render();if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'updated='+result.updated+'\n');}).catch(error=>{console.error(error);process.exitCode=1;});
