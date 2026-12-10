// Refresh public editorial inputs without rendering unrelated image assets.
const fs=require('node:fs'),path=require('node:path');
async function main(){for(const [endpoint,file] of [['marketBriefings','market-briefings.json'],['moverResearchNews','mover-research.json']]){
 const items=[],seen=new Set();let after=null;
 do{const r=await fetch('https://us-central1-stocker-fcda2.cloudfunctions.net/'+endpoint+(after?'?after='+encodeURIComponent(after):''),{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error(endpoint+' HTTP '+r.status);const d=await r.json();if(!Array.isArray(d.items)||d.items.some(a=>!a.id||!a.title||!a.slug||!a.publishedAt))throw Error('Invalid '+endpoint);items.push(...d.items);after=d.next||null;if(after&&seen.has(after))throw Error('Repeated cursor');if(after)seen.add(after);}while(after);
 if(!items.length)throw Error('Empty '+endpoint+' would discard research');
 const dest=path.join(__dirname,'../data',file);fs.writeFileSync(dest+'.tmp',JSON.stringify([...new Map(items.map(a=>[a.id,a])).values()],null,2)+'\n');fs.renameSync(dest+'.tmp',dest);console.log(endpoint,items.length,'articles; newest',items.map(a=>a.sessionDate).sort().at(-1));
}}
main().catch(e=>{console.error(e);process.exitCode=1;});
